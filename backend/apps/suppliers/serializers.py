# suppliers/serializers.py
from rest_framework import serializers
from django.db.models import Count, Sum
from .models import Supplier


class SupplierSerializer(serializers.ModelSerializer):
    """Supplier serializer with all fields"""
    
    total_purchases = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        read_only=True
    )
    product_count = serializers.SerializerMethodField()
    total_orders = serializers.SerializerMethodField()
    total_spent = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    website = serializers.CharField(required=False, allow_blank=True)
    
    class Meta:
        model = Supplier
        fields = [
            'id',
            'name',
            'contact_person',
            'email',
            'phone',
            'address',
            'city',
            'state',
            'country',
            'pincode',
            'gst_no',
            'pan_no',
            'credit_days',
            'is_active',
            'notes',
            'website',
            'total_purchases',
            'product_count',
            'total_orders',
            'total_spent',
            'rating',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at', 'product_count', 'total_orders', 'total_spent', 'rating']
    
    def get_product_count(self, obj):
        """Count products supplied by this supplier"""
        try:
            return obj.products.count()
        except:
            return 0
    
    def get_total_orders(self, obj):
        """Get total number of purchase orders"""
        try:
            return obj.purchases.count()
        except:
            return 0
    
    def get_total_spent(self, obj):
        """Get total amount spent on purchases"""
        try:
            from apps.purchases.models import Purchase
            total = Purchase.objects.filter(supplier=obj).aggregate(total=Sum('total_amount'))['total']
            return float(total or 0)
        except:
            return 0
    
    def get_rating(self, obj):
        """Get supplier rating (placeholder - can be enhanced)"""
        return 4.5


class SupplierListSerializer(serializers.ModelSerializer):
    """Lightweight supplier serializer for list view"""
    
    product_count = serializers.SerializerMethodField()
    total_orders = serializers.SerializerMethodField()
    total_spent = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    
    class Meta:
        model = Supplier
        fields = [
            'id',
            'name',
            'contact_person',
            'phone',
            'email',
            'city',
            'is_active',
            'product_count',
            'total_orders',
            'total_spent',
            'rating'
        ]
    
    def get_product_count(self, obj):
        """Count products supplied by this supplier"""
        try:
            return obj.products.count()
        except:
            return 0
    
    def get_total_orders(self, obj):
        """Get total number of purchase orders"""
        try:
            return obj.purchases.count()
        except:
            return 0
    
    def get_total_spent(self, obj):
        """Get total amount spent on purchases"""
        try:
            from apps.purchases.models import Purchase
            total = Purchase.objects.filter(supplier=obj).aggregate(total=Sum('total_amount'))['total']
            return float(total or 0)
        except:
            return 0
    
    def get_rating(self, obj):
        """Get supplier rating (placeholder - can be enhanced)"""
        return 4.5
