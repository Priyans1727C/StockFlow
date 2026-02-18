# purchases/admin.py
from django.contrib import admin
from .models import Purchase, PurchaseItem, PurchasePayment


class PurchaseItemInline(admin.TabularInline):
    """Inline admin for purchase items"""
    model = PurchaseItem
    extra = 1
    fields = ['product', 'quantity', 'unit_cost', 'total_cost', 'notes']
    readonly_fields = ['total_cost']
    autocomplete_fields = ['product']


class PurchasePaymentInline(admin.StackedInline):
    """Inline admin for purchase payment"""
    model = PurchasePayment
    extra = 0
    fields = ['method', 'amount', 'reference_no', 'status', 'payment_date', 'notes']
    readonly_fields = ['payment_date']


@admin.register(Purchase)
class PurchaseAdmin(admin.ModelAdmin):
    """Admin interface for Purchase"""
    
    list_display = [
        'invoice_no',
        'supplier',
        'total_amount',
        'status',
        'payment_mode',
        'purchase_date',
        'created_at'
    ]
    
    list_filter = [
        'status',
        'payment_mode',
        'purchase_date',
        'created_at',
        'supplier'
    ]
    
    search_fields = [
        'invoice_no',
        'supplier__name',
        'notes'
    ]
    
    readonly_fields = [
        'invoice_no',
        'subtotal',
        'total_amount',
        'total_items',
        'total_quantity',
        'created_at',
        'updated_at'
    ]
    
    autocomplete_fields = ['supplier', 'user']
    
    fieldsets = (
        ('Purchase Information', {
            'fields': (
                'invoice_no',
                'supplier',
                'user',
                'purchase_date',
                'status'
            )
        }),
        ('Financial Details', {
            'fields': (
                'subtotal',
                'tax_amount',
                'discount',
                'total_amount',
                'payment_mode'
            )
        }),
        ('Additional Information', {
            'fields': (
                'notes',
                'total_items',
                'total_quantity',
                'created_at',
                'updated_at'
            ),
            'classes': ('collapse',)
        }),
    )
    
    inlines = [PurchaseItemInline, PurchasePaymentInline]
    
    def get_readonly_fields(self, request, obj=None):
        """Make invoice_no readonly only for existing objects"""
        if obj:  # Editing existing object
            return self.readonly_fields
        return [f for f in self.readonly_fields if f != 'invoice_no']


@admin.register(PurchaseItem)
class PurchaseItemAdmin(admin.ModelAdmin):
    """Admin interface for PurchaseItem"""
    
    list_display = [
        'purchase',
        'product',
        'quantity',
        'unit_cost',
        'total_cost',
        'created_at'
    ]
    
    list_filter = ['purchase__purchase_date', 'created_at']
    
    search_fields = [
        'purchase__invoice_no',
        'product__name',
        'product__sku'
    ]
    
    readonly_fields = ['total_cost', 'created_at']
    
    autocomplete_fields = ['purchase', 'product']


@admin.register(PurchasePayment)
class PurchasePaymentAdmin(admin.ModelAdmin):
    """Admin interface for PurchasePayment"""
    
    list_display = [
        'purchase',
        'method',
        'amount',
        'status',
        'reference_no',
        'payment_date'
    ]
    
    list_filter = ['status', 'method', 'payment_date']
    
    search_fields = [
        'purchase__invoice_no',
        'reference_no'
    ]
    
    readonly_fields = ['payment_date', 'created_at']
    
    autocomplete_fields = ['purchase']
    
    fieldsets = (
        ('Payment Information', {
            'fields': ('purchase', 'method', 'amount', 'status')
        }),
        ('Reference Details', {
            'fields': ('reference_no', 'payment_date', 'notes')
        }),
        ('Metadata', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )
