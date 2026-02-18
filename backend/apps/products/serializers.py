from rest_framework import serializers
from django.db import transaction
from .models import Category, Brand, Unit, Product, Stock, StockHistory


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'description', 'is_active', 'product_count', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_product_count(self, obj):
        return obj.products.filter(is_active=True).count()


class BrandSerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = Brand
        fields = ['id', 'name', 'is_active', 'product_count', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_product_count(self, obj):
        return obj.products.filter(is_active=True).count()


class UnitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Unit
        fields = ['id', 'name', 'symbol', 'created_at']
        read_only_fields = ['id', 'created_at']


class StockSerializer(serializers.ModelSerializer):
    is_low_stock = serializers.ReadOnlyField()
    needs_reorder = serializers.ReadOnlyField()

    class Meta:
        model = Stock
        fields = ['id', 'quantity', 'minimum_level', 'reorder_level', 'is_low_stock', 'needs_reorder', 'last_restock_date', 'updated_at']
        read_only_fields = ['id', 'last_restock_date', 'updated_at']


class StockHistorySerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)

    class Meta:
        model = StockHistory
        fields = ['id', 'product', 'product_name', 'product_sku', 'change_type', 'quantity', 'quantity_before', 'quantity_after', 'reference', 'notes', 'created_at']
        read_only_fields = ['id', 'quantity_before', 'quantity_after', 'created_at']

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError("Quantity must be greater than 0")
        return value


class ProductListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for product lists"""
    category_name = serializers.CharField(source='category.name', read_only=True)
    brand_name = serializers.CharField(source='brand.name', read_only=True, allow_null=True)
    unit_name = serializers.CharField(source='unit.name', read_only=True, allow_null=True)
    stock_quantity = serializers.SerializerMethodField()
    reorder_level = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()
    profit_margin = serializers.ReadOnlyField()
    total_value = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ['id', 'name', 'sku', 'barcode', 'image', 'category_name', 'brand_name', 'unit_name', 
                  'cost_price', 'selling_price', 'tax_percent', 'stock_quantity', 'reorder_level', 
                  'status', 'profit_margin', 'total_value', 'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_stock_quantity(self, obj):
        try:
            return obj.stock.quantity
        except Stock.DoesNotExist:
            return 0
    
    def get_reorder_level(self, obj):
        try:
            return obj.stock.reorder_level
        except Stock.DoesNotExist:
            return 0
    
    def get_status(self, obj):
        try:
            stock = obj.stock
            if stock.quantity == 0:
                return 'OutOfStock'
            elif stock.quantity <= stock.minimum_level:
                return 'LowStock'
            else:
                return 'InStock'
        except Stock.DoesNotExist:
            return 'OutOfStock'
    
    def get_total_value(self, obj):
        """Calculate total value as selling_price * stock_quantity"""
        try:
            stock = obj.stock
            return float(obj.selling_price * stock.quantity)
        except Stock.DoesNotExist:
            return 0.0


class ProductDetailSerializer(serializers.ModelSerializer):
    """Full serializer for product detail view"""
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        write_only=True,
        source='category'
    )
    brand = BrandSerializer(read_only=True)
    brand_id = serializers.PrimaryKeyRelatedField(
        queryset=Brand.objects.filter(is_active=True),
        write_only=True,
        source='brand',
        required=False,
        allow_null=True
    )
    unit = UnitSerializer(read_only=True)
    unit_id = serializers.PrimaryKeyRelatedField(
        queryset=Unit.objects.all(),
        write_only=True,
        source='unit',
        required=False,
        allow_null=True
    )
    stock = StockSerializer(read_only=True)
    profit_margin = serializers.ReadOnlyField()
    selling_price_with_tax = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = ['id', 'name', 'sku', 'barcode', 'description', 'image', 'category', 'category_id', 
                  'brand', 'brand_id', 'unit', 'unit_id', 'cost_price', 'selling_price', 
                  'tax_percent', 'stock', 'profit_margin', 'selling_price_with_tax', 
                  'is_active', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate(self, data):
        if data.get('selling_price') and data.get('cost_price'):
            if data['selling_price'] < data['cost_price']:
                raise serializers.ValidationError("Selling price cannot be less than cost price")
        return data

    def validate_tax_percent(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError("Tax percent must be between 0 and 100")
        return value

    @transaction.atomic
    def create(self, validated_data):
        product = Product.objects.create(**validated_data)
        # Auto-create stock entry
        Stock.objects.create(product=product)
        return product


class ProductCreateUpdateSerializer(ProductDetailSerializer):
    """Serializer for create/update operations"""
    initial_stock = serializers.IntegerField(
        write_only=True,
        required=False,
        default=0,
        min_value=0,
        help_text="Initial stock quantity for new products"
    )

    class Meta(ProductDetailSerializer.Meta):
        fields = ProductDetailSerializer.Meta.fields + ['initial_stock']

    @transaction.atomic
    def create(self, validated_data):
        initial_stock = validated_data.pop('initial_stock', 0)
        product = Product.objects.create(**validated_data)
        # Create stock entry with initial quantity
        Stock.objects.create(product=product, quantity=initial_stock)
        return product

    @transaction.atomic
    def update(self, instance, validated_data):
        initial_stock = validated_data.pop('initial_stock', None)
        product = super().update(instance, validated_data)
        
        # Update stock quantity if provided
        if initial_stock is not None:
            stock = product.stock
            stock.quantity = initial_stock
            stock.save(update_fields=['quantity', 'updated_at'])
        
        return product
