from django.contrib import admin
from .models import Sale, SaleItem, Payment


class SaleItemInline(admin.TabularInline):
    model = SaleItem
    extra = 1
    fields = ['product', 'quantity', 'unit_price', 'total_price']
    readonly_fields = ['total_price']


class PaymentInline(admin.StackedInline):
    model = Payment
    extra = 0
    fields = ['method', 'amount', 'transaction_id', 'status']
    readonly_fields = ['amount']


@admin.register(Sale)
class SaleAdmin(admin.ModelAdmin):
    list_display = ['invoice_no', 'user', 'total_amount', 'payment_mode', 'status', 'created_at']
    list_filter = ['status', 'payment_mode', 'created_at']
    search_fields = ['invoice_no', 'user__email']
    readonly_fields = ['invoice_no', 'subtotal', 'tax_amount', 'total_amount', 'created_at', 'updated_at']
    fieldsets = (
        ('Invoice Info', {
            'fields': ('invoice_no', 'user', 'status')
        }),
        ('Amounts', {
            'fields': ('subtotal', 'tax_amount', 'discount', 'total_amount')
        }),
        ('Payment', {
            'fields': ('payment_mode',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    inlines = [SaleItemInline, PaymentInline]


@admin.register(SaleItem)
class SaleItemAdmin(admin.ModelAdmin):
    list_display = ['sale', 'product', 'quantity', 'unit_price', 'total_price']
    list_filter = ['created_at']
    search_fields = ['sale__invoice_no', 'product__name', 'product__sku']
    readonly_fields = ['total_price', 'created_at']


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['sale', 'method', 'amount', 'status', 'created_at']
    list_filter = ['status', 'method', 'created_at']
    search_fields = ['sale__invoice_no', 'transaction_id']
    readonly_fields = ['created_at']
