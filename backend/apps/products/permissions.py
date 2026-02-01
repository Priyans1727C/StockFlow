from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsStaffOrReadOnly(BasePermission):
    """
    Allow staff/admin to create/edit products.
    Allow everyone to read.
    """
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return request.user.is_authenticated and request.user.role in ["STAFF", "ADMIN"]


class IsStaff(BasePermission):
    """Only staff and admin can access"""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ["STAFF", "ADMIN"]
