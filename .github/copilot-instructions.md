# AI Coding Agent Instructions for Inventory Backend

## Architecture Overview

This is a **Django REST Framework + Celery async task backend** for user authentication and product management. Key separation:
- **`apps/users/`** - User authentication, profiles, email verification (REST API endpoints)
- **`apps/products/`** - Product catalog (structure in place, implementation ongoing)
- **`core/`** - Django settings, URL routing, Celery configuration (see `core/settings.py` for configuration details)

### Critical Data Flows

1. **User Registration** → `UserRegisterView` → Celery task `send_verification_email` → `VerificationService` → Email sent asynchronously
2. **Email Verification** → User clicks link with `uidb64`/`token` → `VerifyEmailView` calls `VerificationService.activate_user()`
3. **Password Reset** → Similar async flow using `send_verification_password_email` task
4. **JWT Authentication** → `rest_framework_simplejwt` handles access/refresh token cookies (see `set_refresh_cookie` in `auth.py`)

## Key Patterns & Conventions

### Custom User Model
- Located in `apps/users/models.py` - email-based auth (not username)
- Roles: ADMIN, STAFF, CUSTOMER (stored as CharField with TextChoices)
- Always use `User = get_user_model()` to reference the model

### Permission Classes (Custom)
Location: `apps/users/permissions.py`
- `IsUser` - requires `is_authenticated` AND `is_email_verified` (common gate for most endpoints)
- `IsAdmin` / `IsStaff` - role-based
- `IsStaffOrReadOnly` - allow reads to anyone, writes to staff only

### Throttling Strategy
Scope-based throttling in `apps/users/throttling.py`:
- **Login endpoints**: `LoginBurstThrottle` (4/min) + `LoginSustainedThrottle`
- **Register**: `throttle_scope = "register"` (10/min)
- **Email verification**: `throttle_scope = "verify_email"` (2/hour)
- **Password reset**: `throttle_scope = "verify_reset_password"` (3/hour)
- Always set `throttle_scope` on APIView/ViewSet, don't rely on global defaults

### Service Layer
All business logic isolated in `apps/users/services/`:
- `email_service.py` - SMTP handling via `EmailService` class
- `verification_service.py` - Token generation/validation (used by views + tasks)
- `token_service.py` - JWT token utilities
- Keep views thin; delegate to services for complex operations

### Celery Task Pattern
```python
@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def send_verification_email(self, user_id, base_url):
    try:
        user = User.objects.only("id", "email", "is_active", "password").get(id=user_id)
        VerificationService.send_verification_email(user=user, base_url=base_url)
    except User.DoesNotExist:
        return f"User with id={user_id} does not exist"
    except Exception as exec:
        raise self.retry(exec=exec)
```
- Always fetch minimal fields with `.only()` to reduce DB load
- Pass user_id (not user object) to tasks for serialization safety
- Use `bind=True` for retry logic; catch exceptions explicitly

### Model Image Handling
`UserProfile.image` uses Django signals to auto-cleanup old files:
- `pre_save` signal deletes old image when updated (in `signals.py`)
- `post_delete` signal cleans up on profile deletion
- Always use `transaction.atomic()` in serializers that handle file updates (see `UserProfileSerializer.update()`)

### Serializer Validation Patterns
- `UserProfileSerializer` - Profile image with size validation (2MB max)
- `UserRegisterSerializer` - Custom validation with transaction safety
- **File uploads**: Use `MultiPartParser, FormParser, JSONParser` on views (see `UserProfileViewSet`)
- **Write-only fields**: Use `write_only=True` for transient fields like `remove_image`

## Critical Developer Workflows

### Setup & Database Migrations
```bash
# Activate venv first
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser  # Creates ADMIN role user
```

### Run Local Server
```bash
# Terminal 1: Django dev server
python manage.py runserver

# Terminal 2: Celery worker (required for email tasks to process)
celery -A core worker -l info
```
**Note**: Without Celery worker running, async email tasks queue but don't execute - testing requires both.

### Run Tests
```bash
python manage.py test
```
Tests located in `tests.py` files within each app.

### Adding New Endpoints
1. Add view in `views.py` with appropriate `permission_classes` + `throttle_scope`
2. Add URL in `urls.py` (URLs grouped by `api/v1/auth/` prefix)
3. If async work needed, create `@shared_task` in `tasks.py`
4. If image/file handling, use signal pattern in `signals.py`

## Integration Points & External Dependencies

### Environment Variables
Loaded via `python-decouple.config()` in `settings.py`:
- `SECRET_KEY` - Required, Django app secret
- `DEBUG` - Boolean, default False
- `ALLOWED_HOSTS` - Comma-separated list
- `ACCESS_TOKEN_LIFETIME_MINUTES` - JWT TTL (default 15)
- `REFRESH_TOKEN_LIFETIME_DAYS` - Refresh token TTL (default 7)
- `DB_ENGINE`, `DB_NAME` - Database config (defaults to SQLite)

### Email Configuration
Set in `settings.py` (lines 200+):
- Uses Django's `EmailMultiAlternatives` for HTML emails
- `DEFAULT_FROM_EMAIL` must be configured in settings
- Email templates in `apps/users/utils/email_templates.py`

### Installed Third-Party Packages (from settings.py)
- `rest_framework`, `rest_framework_simplejwt` - DRF + JWT tokens + token blacklist
- `django_filters` - Query filtering on API endpoints
- `celery` + `eventlet` - Async task queue (see `core/celery.py` monkey-patching)
- `corsheaders` - CORS middleware (defined but may need configuration)

## Debugging Tips

### Common Issues
1. **Celery tasks not executing**: Ensure worker is running (`celery -A core worker -l info`)
2. **Email not sending**: Check `EmailService` in views - may be silently failing; add logging
3. **JWT token problems**: Verify token scope in `SIMPLE_JWT` settings matches client expectations
4. **Throttling blocking requests**: Check `throttle_scope` matches `DEFAULT_THROTTLE_RATES` key
5. **File upload fails**: Ensure `MultiPartParser` is in `parser_classes` on the view

### Useful Django Commands
- `python manage.py dbshell` - Access SQLite REPL
- `python manage.py shell` - Python REPL with Django context
- `python manage.py createsuperuser` - Add admin user
- `python manage.py collectstatic` - Gather static files

## Files to Reference When Adding Features

- **New authentication method**: `apps/users/views.py`, `apps/users/auth.py`, `SIMPLE_JWT` in settings
- **New role/permission**: `apps/users/models.py` (Roles enum), `apps/users/permissions.py`
- **New async task**: `apps/users/tasks.py`, ensure Celery worker is configured
- **New API endpoint**: `core/urls.py` for routing, `apps/{app}/urls.py` for endpoint mapping
- **Email notifications**: `apps/users/services/email_service.py`, `apps/users/utils/email_templates.py`
- **User profile features**: `apps/users/models.py` (UserProfile model), `apps/users/serializers.py`, `apps/users/signals.py`
