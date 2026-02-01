from django.contrib import admin
from .models import Category, Brand, Unit, Product, Stock, StockHistory


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'is_active', 'created_at']
    list_filter = ['is_active', 'created_at']
    search_fields = ['name']
    readonly_fields = ['created_at']


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ['name', 'is_active', 'created_at']
    list_filter = ['is_active', 'created_at']
    search_fields = ['name']
    readonly_fields = ['created_at']


@admin.register(Unit)
class UnitAdmin(admin.ModelAdmin):
    list_display = ['name', 'symbol', 'created_at']
    search_fields = ['name', 'symbol']
    readonly_fields = ['created_at']


class StockInline(admin.TabularInline):
    model = Stock
    extra = 0
    fields = ['quantity', 'minimum_level', 'reorder_level', 'is_low_stock', 'needs_reorder']
    readonly_fields = ['is_low_stock', 'needs_reorder']


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name', 'sku', 'category', 'brand', 'cost_price', 'selling_price', 'is_active', 'created_at']
    list_filter = ['category', 'brand', 'is_active', 'created_at']
    search_fields = ['name', 'sku', 'barcode']
    readonly_fields = ['created_at', 'updated_at', 'profit_margin', 'selling_price_with_tax']
    fieldsets = (
        ('Product Information', {
            'fields': ('name', 'sku', 'barcode', 'description', 'category', 'brand', 'unit')
        }),
        ('Pricing', {
            'fields': ('cost_price', 'selling_price', 'tax_percent', 'profit_margin', 'selling_price_with_tax')
        }),
        ('Status', {
            'fields': ('is_active',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    inlines = [StockInline]


@admin.register(Stock)
class StockAdmin(admin.ModelAdmin):
    list_display = ['product', 'quantity', 'minimum_level', 'reorder_level', 'is_low_stock', 'needs_reorder', 'updated_at']
    list_filter = ['updated_at']
    search_fields = ['product__name', 'product__sku']
    readonly_fields = ['updated_at', 'is_low_stock', 'needs_reorder']


@admin.register(StockHistory)
class StockHistoryAdmin(admin.ModelAdmin):
    list_display = ['product', 'change_type', 'quantity', 'quantity_before', 'quantity_after', 'created_at']
    list_filter = ['change_type', 'created_at']
    search_fields = ['product__name', 'product__sku', 'reference']
    readonly_fields = ['created_at']
    fieldsets = (
        ('Product & Type', {
            'fields': ('product', 'change_type')
        }),
        ('Quantities', {
            'fields': ('quantity', 'quantity_before', 'quantity_after')
        }),
        ('Additional Info', {
            'fields': ('reference', 'notes')
        }),
        ('Timestamp', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )
