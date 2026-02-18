# purchases/serializers.py
from rest_framework import serializers
from django.db import transaction
from decimal import Decimal

from .models import Purchase, PurchaseItem, PurchasePayment
from apps.products.models import Product
from apps.suppliers.serializers import SupplierListSerializer


class PurchaseItemSerializer(serializers.ModelSerializer):
    """Serializer for purchase items"""
    
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)
    
    class Meta:
        model = PurchaseItem
        fields = [
            'id',
            'product',
            'product_name',
            'product_sku',
            'quantity',
            'unit_cost',
            'total_cost',
            'notes',
            'created_at'
        ]
        read_only_fields = ['total_cost', 'created_at']


class PurchasePaymentSerializer(serializers.ModelSerializer):
    """Serializer for purchase payment"""
    
    class Meta:
        model = PurchasePayment
        fields = [
            'id',
            'method',
            'amount',
            'reference_no',
            'status',
            'payment_date',
            'notes',
            'created_at'
        ]
        read_only_fields = ['payment_date', 'created_at']


class PurchaseListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for purchase list"""
    
    supplier_name = serializers.CharField(source='supplier.name', read_only=True)
    total_items = serializers.IntegerField(read_only=True)
    
    class Meta:
        model = Purchase
        fields = [
            'id',
            'invoice_no',
            'po_number',
            'supplier',
            'supplier_name',
            'total_amount',
            'status',
            'purchase_date',
            'expected_delivery_date',
            'received_date',
            'payment_terms',
            'total_items',
            'created_at'
        ]


class PurchaseDetailSerializer(serializers.ModelSerializer):
    """Detailed serializer for purchase with nested items and payment"""
    
    items = PurchaseItemSerializer(many=True, read_only=True)
    payment = PurchasePaymentSerializer(read_only=True)
    supplier = SupplierListSerializer(read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)
    total_items = serializers.IntegerField(read_only=True)
    total_quantity = serializers.IntegerField(read_only=True)
    
    class Meta:
        model = Purchase
        fields = [
            'id',
            'invoice_no',
            'supplier',
            'user_email',
            'subtotal',
            'tax_amount',
            'discount',
            'total_amount',
            'payment_mode',
            'status',
            'purchase_date',
            'notes',
            'items',
            'payment',
            'total_items',
            'total_quantity',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['invoice_no', 'created_at', 'updated_at']


class PurchaseItemCreateSerializer(serializers.Serializer):
    """Serializer for creating purchase items within a purchase"""
    
    product_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1)
    unit_cost = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal('0.01'))
    notes = serializers.CharField(required=False, allow_blank=True)
    
    def validate_product_id(self, value):
        """Validate that product exists"""
        if not Product.objects.filter(id=value).exists():
            raise serializers.ValidationError(f"Product with id {value} does not exist")
        return value


class PurchaseCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating a new purchase with items"""
    
    items = PurchaseItemCreateSerializer(many=True, write_only=True)
    payment_reference_no = serializers.CharField(
        required=False,
        allow_blank=True,
        write_only=True
    )
    payment_status = serializers.ChoiceField(
        choices=PurchasePayment.PaymentStatus.choices,
        default=PurchasePayment.PaymentStatus.SUCCESS,
        write_only=True
    )
    
    class Meta:
        model = Purchase
        fields = [
            'supplier',
            'tax_amount',
            'discount',
            'payment_mode',
            'status',
            'purchase_date',
            'notes',
            'items',
            'payment_reference_no',
            'payment_status'
        ]
    
    def validate_items(self, value):
        """Validate that at least one item is provided"""
        if not value:
            raise serializers.ValidationError("At least one item is required")
        return value
    
    def validate(self, attrs):
        """Validate supplier exists"""
        supplier = attrs.get('supplier')
        if not supplier:
            raise serializers.ValidationError({"supplier": "Supplier is required"})
        return attrs
    
    @transaction.atomic
    def create(self, validated_data):
        """Create purchase with items and payment"""
        items_data = validated_data.pop('items')
        payment_reference_no = validated_data.pop('payment_reference_no', '')
        payment_status = validated_data.pop('payment_status', PurchasePayment.PaymentStatus.SUCCESS)
        
        # Set user from request context
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            validated_data['user'] = request.user
        
        # Create purchase
        purchase = Purchase.objects.create(**validated_data)
        
        # Create purchase items
        subtotal = Decimal('0.00')
        for item_data in items_data:
            product_id = item_data.pop('product_id')
            product = Product.objects.get(id=product_id)
            
            item = PurchaseItem.objects.create(
                purchase=purchase,
                product=product,
                **item_data
            )
            subtotal += item.total_cost
        
        # Update purchase totals
        purchase.subtotal = subtotal
        purchase.total_amount = subtotal + purchase.tax_amount - purchase.discount
        purchase.save()
        
        # Create payment record
        PurchasePayment.objects.create(
            purchase=purchase,
            method=purchase.payment_mode,
            amount=purchase.total_amount,
            reference_no=payment_reference_no,
            status=payment_status
        )
        
        return purchase


class PurchaseUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating purchase (limited fields)"""
    
    class Meta:
        model = Purchase
        fields = [
            'tax_amount',
            'discount',
            'status',
            'notes'
        ]
    
    def update(self, instance, validated_data):
        """Update purchase and recalculate totals"""
        instance = super().update(instance, validated_data)
        
        # Recalculate total_amount if tax or discount changed
        if 'tax_amount' in validated_data or 'discount' in validated_data:
            instance.total_amount = instance.subtotal + instance.tax_amount - instance.discount
            instance.save()
        
        return instance
