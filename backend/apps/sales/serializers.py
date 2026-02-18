from rest_framework import serializers
from django.db import transaction
from django.contrib.auth import get_user_model
from decimal import Decimal
from .models import Sale, SaleItem, Payment
from apps.products.models import Product
from apps.products.serializers import ProductListSerializer

User = get_user_model()


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ['id', 'method', 'amount', 'transaction_id', 'status', 'created_at']
        read_only_fields = ['id', 'created_at']


class SaleItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    product = ProductListSerializer(read_only=True)
    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.filter(is_active=True),
        write_only=True,
        source='product'
    )

    class Meta:
        model = SaleItem
        fields = ['id', 'product', 'product_id', 'product_name', 'product_sku', 'quantity', 'unit_price', 'total_price', 'created_at']
        read_only_fields = ['id', 'total_price', 'created_at']

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError("Quantity must be greater than 0")
        return value

    def validate_unit_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("Unit price must be greater than 0")
        return value


class SaleListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for sale lists"""
    user_email = serializers.CharField(source='user.email', read_only=True)
    payment_status = serializers.CharField(source='get_status_display', read_only=True)
    items_count = serializers.SerializerMethodField()

    class Meta:
        model = Sale
        fields = ['id', 'invoice_no', 'so_number', 'customer_name', 'user_email', 
                  'subtotal', 'tax_amount', 'discount', 'total_amount', 'payment_mode', 
                  'status', 'payment_status', 'items_count', 'sale_date', 'delivery_date', 
                  'payment_terms', 'created_at']
        read_only_fields = ['id', 'invoice_no', 'created_at']

    def get_items_count(self, obj):
        return obj.items.count()


class SaleDetailSerializer(serializers.ModelSerializer):
    """Full serializer for sale detail view"""
    user_email = serializers.CharField(source='user.email', read_only=True)
    items = SaleItemSerializer(many=True, read_only=True)
    payment = PaymentSerializer(read_only=True)
    payment_status = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Sale
        fields = ['id', 'invoice_no', 'user_email', 'items', 'subtotal', 'tax_amount', 
                  'discount', 'total_amount', 'payment_mode', 'status', 'payment_status', 
                  'payment', 'created_at', 'updated_at']
        read_only_fields = ['id', 'invoice_no', 'subtotal', 'tax_amount', 'total_amount', 'created_at', 'updated_at']


class SaleCreateSerializer(serializers.Serializer):
    """Serializer for creating sales with items"""
    customer_name = serializers.CharField(max_length=200, required=True)
    sale_date = serializers.DateField(required=True)
    delivery_date = serializers.DateField(required=False, allow_null=True)
    payment_terms = serializers.CharField(max_length=50, required=False)
    payment_mode = serializers.ChoiceField(choices=Sale.PAYMENT_CHOICES, required=True)
    status = serializers.ChoiceField(choices=Sale.STATUS_CHOICES, required=False, default='PENDING')
    shipping_address = serializers.CharField(required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True)
    items = SaleItemSerializer(many=True)
    discount = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, default=0)

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError("At least one item is required")
        return value

    def validate_discount(self, value):
        if value < 0:
            raise serializers.ValidationError("Discount cannot be negative")
        return value

    @transaction.atomic
    def create(self, validated_data):
        """Create sale with items and payment"""
        items_data = validated_data.pop('items')
        user = self.context['request'].user
        discount = validated_data.pop('discount', 0)

        # Extract fields
        customer_name = validated_data.pop('customer_name')
        sale_date = validated_data.pop('sale_date')
        delivery_date = validated_data.pop('delivery_date', None)
        payment_terms = validated_data.pop('payment_terms', 'Net 30')
        payment_mode = validated_data.pop('payment_mode')
        status = validated_data.pop('status', 'PENDING')
        shipping_address = validated_data.pop('shipping_address', '')
        notes = validated_data.pop('notes', '')

        # Calculate totals
        subtotal = Decimal('0')
        tax_amount = Decimal('0')

        for item in items_data:
            product = item['product']
            item_total = Decimal(str(item['quantity'])) * Decimal(str(item['unit_price']))
            subtotal += item_total

            # Calculate tax for this item
            tax_percent = Decimal(str(product.tax_percent)) if product.tax_percent else Decimal('0')
            tax_amount += (item_total * tax_percent / Decimal('100'))

        total_amount = subtotal + tax_amount - Decimal(str(discount))

        # Create sale
        sale = Sale.objects.create(
            user=user,
            customer_name=customer_name,
            sale_date=sale_date,
            delivery_date=delivery_date,
            payment_terms=payment_terms,
            shipping_address=shipping_address,
            notes=notes,
            subtotal=subtotal,
            tax_amount=tax_amount,
            discount=discount,
            total_amount=total_amount,
            payment_mode=payment_mode,
            status=status
        )

        # Create sale items
        for item_data in items_data:
            SaleItem.objects.create(
                sale=sale,
                **item_data
            )

        # Create payment record
        Payment.objects.create(
            sale=sale,
            method=payment_mode,
            amount=total_amount,
            status='PENDING'
        )

        # Update stock - reduce inventory
        from apps.products.services import ProductService
        for item_data in items_data:
            product = item_data['product']
            ProductService.adjust_stock(
                product=product,
                change_type='OUT',
                quantity=item_data['quantity'],
                notes=f"Sale {sale.invoice_no}"
            )

        return sale
