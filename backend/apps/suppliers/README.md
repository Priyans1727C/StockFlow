# Suppliers Module - Quick Reference

## Overview
The Suppliers module manages vendor/supplier master data for the inventory system.

---

## Quick Setup

```bash
# Already included in INSTALLED_APPS
# Already routed in core/urls.py

# Run migrations
python manage.py makemigrations apps.suppliers
python manage.py migrate
```

---

## API Endpoints

### List Suppliers
```bash
GET /api/v1/suppliers/suppliers/
```

### Create Supplier
```bash
POST /api/v1/suppliers/suppliers/
Content-Type: application/json

{
  "name": "ABC Suppliers Ltd",
  "contact_person": "John Doe",
  "email": "john@abc.com",
  "phone": "+1234567890",
  "address": "123 Main St",
  "city": "New York",
  "state": "NY",
  "country": "USA",
  "pincode": "10001",
  "gst_no": "GST123456",
  "pan_no": "ABCDE1234F",
  "credit_days": 30,
  "is_active": true
}
```

### Get Supplier Details
```bash
GET /api/v1/suppliers/suppliers/{id}/
```

### Update Supplier
```bash
PATCH /api/v1/suppliers/suppliers/{id}/
Content-Type: application/json

{
  "credit_days": 45,
  "notes": "Preferred supplier"
}
```

### Get Active Suppliers Only
```bash
GET /api/v1/suppliers/suppliers/active/
```

---

## Model Fields

- `name` - Supplier name (unique, required)
- `contact_person` - Contact person name
- `email` - Email address (validated)
- `phone` - Phone number (validated format)
- `address`, `city`, `state`, `country`, `pincode` - Address details
- `gst_no` - GST number
- `pan_no` - PAN number
- `credit_days` - Number of days credit allowed (default 0)
- `is_active` - Active status (default true)
- `notes` - Additional notes

**Computed Property:**
- `total_purchases` - Total purchase amount from supplier

---

## Filters & Search

**Filter by:**
- `is_active=true`
- `city=New York`
- `state=NY`
- `country=USA`

**Search in:**
- name, contact_person, email, phone, gst_no

**Order by:**
- name, created_at, city

---

## Permissions

- **List/Read**: Anyone (public)
- **Create/Update/Delete**: STAFF and ADMIN only

---

## Usage in Purchases

When creating a purchase:
```json
{
  "supplier": 1,  // Supplier ID
  "items": [...]
}
```

The supplier relationship is PROTECT, so you cannot delete a supplier that has purchases.

---

## Admin Interface

Access via Django admin: `/admin/suppliers/supplier/`

Features:
- Search by name, email, phone, GST, PAN
- Filter by active status, city, state, country
- Inline editing
- Readonly timestamps

---

## Example Workflow

```bash
# 1. Create supplier
curl -X POST http://localhost:8000/api/v1/suppliers/suppliers/ \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "TechCorp",
    "email": "sales@techcorp.com",
    "phone": "+1234567890",
    "city": "San Francisco",
    "credit_days": 30
  }'

# 2. Get all active suppliers
curl http://localhost:8000/api/v1/suppliers/suppliers/active/

# 3. Use supplier in purchase
curl -X POST http://localhost:8000/api/v1/purchases/purchases/ \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "supplier": 1,
    "items": [...]
  }'
```

---

## Testing

```bash
python manage.py test apps.suppliers -v 2
```

---

**Status:** ✅ Production Ready
