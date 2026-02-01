from rest_framework import serializers
from django.db import transaction
from django.contrib.auth import get_user_model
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
        fields = ['id', 'invoice_no', 'user_email', 'subtotal', 'tax_amount', 'discount', 
                  'total_amount', 'payment_mode', 'status', 'items_count', 'created_at']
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
    items = SaleItemSerializer(many=True)
    discount = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, default=0)
    payment_mode = serializers.ChoiceField(choices=Sale.PAYMENT_CHOICES)
    transaction_id = serializers.CharField(max_length=100, required=False, allow_blank=True)

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError("At least one item is required")
        return value

    def validate_discount(self, value):
        if value < 0:
            raise serializers.ValidationError("Discount cannot be negative")
        return value

    @transaction.atomic
    def create(self, validated_data, user):
        """Create sale with items and payment"""
        items_data = validated_data.pop('items')
        discount = validated_data.pop('discount', 0)
        payment_mode = validated_data.pop('payment_mode')
        transaction_id = validated_data.pop('transaction_id', '')

        # Calculate totals
        subtotal = sum(item['quantity'] * item['unit_price'] for item in items_data)
        
        # Calculate tax (assuming each item might have tax - using product tax)
        tax_amount = 0
        for item in items_data:
            product = item['product']
            tax_amount += (item['quantity'] * item['unit_price'] * product.tax_percent / 100)

        total_amount = subtotal + tax_amount - discount

        # Create sale
        sale = Sale.objects.create(
            user=user,
            subtotal=subtotal,
            tax_amount=tax_amount,
            discount=discount,
            total_amount=total_amount,
            payment_mode=payment_mode,
            status='PAID'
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
            transaction_id=transaction_id,
            status='SUCCESS'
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
