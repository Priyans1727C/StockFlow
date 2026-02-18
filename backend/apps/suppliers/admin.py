# suppliers/admin.py
from django.contrib import admin
from .models import Supplier


@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):
    list_display = [
        'name',
        'contact_person',
        'phone',
        'email',
        'city',
        'credit_days',
        'is_active',
        'created_at'
    ]
    
    list_filter = ['is_active', 'city', 'state', 'country', 'created_at']
    
    search_fields = [
        'name',
        'contact_person',
        'email',
        'phone',
        'gst_no',
        'pan_no'
    ]
    
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('name', 'contact_person', 'is_active')
        }),
        ('Contact Details', {
            'fields': ('email', 'phone', 'address', 'city', 'state', 'country', 'pincode')
        }),
        ('Tax Information', {
            'fields': ('gst_no', 'pan_no')
        }),
        ('Payment Terms', {
            'fields': ('credit_days',)
        }),
        ('Additional Information', {
            'fields': ('notes', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
