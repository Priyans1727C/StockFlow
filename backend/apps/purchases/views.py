# purchases/views.py
from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db import transaction
from django.utils import timezone
from django.db.models import Sum, Count, Avg
from datetime import datetime, timedelta

from apps.users.permissions import IsStaffOrReadOnly, IsStaff
from .models import Purchase, PurchaseItem, PurchasePayment
from .serializers import (
    PurchaseListSerializer,
    PurchaseDetailSerializer,
    PurchaseCreateSerializer,
    PurchaseUpdateSerializer,
    PurchaseItemSerializer,
    PurchasePaymentSerializer
)
from .services import PurchaseService, PurchaseAnalyticsService


class PurchaseViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Purchase CRUD operations
    
    list: Get all purchases
    retrieve: Get purchase details with items and payment
    create: Create new purchase with items (auto-updates stock)
    update: Update purchase (limited fields)
    partial_update: Partial update purchase
    destroy: Delete purchase (Staff only)
    
    Custom Actions:
    - cancel_purchase: Cancel a purchase and restore stock
    - purchase_summary: Get purchase statistics
    - pending_payments: Get purchases with pending payments
    - monthly_summary: Get monthly purchase analytics
    """
    
    queryset = Purchase.objects.select_related(
        'supplier',
        'user',
        'payment'
    ).prefetch_related('items__product').all()
    
    permission_classes = [IsStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'payment_mode', 'supplier', 'purchase_date']
    search_fields = ['invoice_no', 'supplier__name', 'notes']
    ordering_fields = ['purchase_date', 'total_amount', 'created_at']
    ordering = ['-created_at']
    throttle_scope = 'purchases'
    
    def get_serializer_class(self):
        """Return appropriate serializer based on action"""
        if self.action == 'list':
            return PurchaseListSerializer
        elif self.action == 'create':
            return PurchaseCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return PurchaseUpdateSerializer
        return PurchaseDetailSerializer
    
    def perform_create(self, serializer):
        """Save purchase with current user"""
        serializer.save()

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """
        Get purchase statistics

        GET /api/v1/purchases/purchases/stats/
        """
        from decimal import Decimal

        # Current month purchases (PAID only)
        now = timezone.now()
        start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

        this_month_total = Purchase.objects.filter(
            status='PAID',
            created_at__gte=start_of_month
        ).aggregate(total=Sum('total_amount'))['total'] or Decimal('0')

        # Pending orders count (PENDING status)
        pending_orders = Purchase.objects.filter(status='PENDING').count()

        # Total orders count (PAID only)
        total_orders = Purchase.objects.filter(status='PAID').count()

        # Average order value (PAID only)
        avg_order = Purchase.objects.filter(status='PAID').aggregate(avg=Avg('total_amount'))['avg'] or Decimal('0')

        return Response({
            'this_month': float(this_month_total),
            'pending_orders': pending_orders,
            'total_orders': total_orders,
            'avg_order_value': float(avg_order),
        })
    
    @action(detail=True, methods=['post'], permission_classes=[IsStaff])
    def cancel_purchase(self, request, pk=None):
        """
        Cancel a purchase and restore stock
        
        POST /api/v1/purchases/purchases/{id}/cancel_purchase/
        """
        purchase = self.get_object()
        
        try:
            cancelled_purchase = PurchaseService.cancel_purchase(purchase)
            serializer = PurchaseDetailSerializer(cancelled_purchase)
            return Response(serializer.data)
        except ValueError as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=False, methods=['get'])
    def purchase_summary(self, request):
        """
        Get purchase statistics with optional filters
        
        GET /api/v1/purchases/purchases/purchase_summary/
        Query params:
        - supplier_id: Filter by supplier
        - start_date: Start date (YYYY-MM-DD)
        - end_date: End date (YYYY-MM-DD)
        """
        supplier_id = request.query_params.get('supplier_id')
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        
        stats = PurchaseService.get_purchase_stats(
            supplier_id=supplier_id,
            start_date=start_date,
            end_date=end_date
        )
        
        return Response(stats)
    
    @action(detail=False, methods=['get'])
    def pending_payments(self, request):
        """
        Get all purchases with pending or partial payments
        
        GET /api/v1/purchases/purchases/pending_payments/
        """
        pending = PurchaseService.get_pending_payments()
        serializer = PurchaseListSerializer(pending, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def top_suppliers(self, request):
        """
        Get top suppliers by purchase amount
        
        GET /api/v1/purchases/purchases/top_suppliers/
        Query params:
        - limit: Number of suppliers (default 10)
        - start_date: Start date (YYYY-MM-DD)
        - end_date: End date (YYYY-MM-DD)
        """
        limit = int(request.query_params.get('limit', 10))
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        
        suppliers = PurchaseService.get_top_suppliers(
            limit=limit,
            start_date=start_date,
            end_date=end_date
        )
        
        return Response(suppliers)
    
    @action(detail=False, methods=['get'])
    def monthly_summary(self, request):
        """
        Get monthly purchase summary
        
        GET /api/v1/purchases/purchases/monthly_summary/
        Query params:
        - year: Year (default: current year)
        - month: Month (default: current month)
        """
        year = request.query_params.get('year')
        month = request.query_params.get('month')
        
        if year:
            year = int(year)
        if month:
            month = int(month)
        
        summary = PurchaseAnalyticsService.get_monthly_purchase_summary(
            year=year,
            month=month
        )
        
        return Response(summary)
    
    @action(detail=False, methods=['get'])
    def most_purchased(self, request):
        """
        Get most frequently purchased products
        
        GET /api/v1/purchases/purchases/most_purchased/
        Query params:
        - limit: Number of products (default 10)
        - days: Number of days to look back (default 30)
        """
        limit = int(request.query_params.get('limit', 10))
        days = int(request.query_params.get('days', 30))
        
        products = PurchaseAnalyticsService.get_most_purchased_products(
            limit=limit,
            days=days
        )
        
        return Response(products)
    
    @action(detail=False, methods=['get'])
    def payment_breakdown(self, request):
        """
        Get payment method breakdown
        
        GET /api/v1/purchases/purchases/payment_breakdown/
        Query params:
        - start_date: Start date (YYYY-MM-DD)
        - end_date: End date (YYYY-MM-DD)
        """
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        
        breakdown = PurchaseAnalyticsService.get_payment_method_breakdown(
            start_date=start_date,
            end_date=end_date
        )
        
        return Response(breakdown)


class PurchaseItemViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only ViewSet for PurchaseItem
    
    list: Get all purchase items
    retrieve: Get purchase item details
    """
    
    queryset = PurchaseItem.objects.select_related(
        'purchase',
        'product'
    ).all()
    
    serializer_class = PurchaseItemSerializer
    permission_classes = [IsStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['purchase', 'product']
    ordering_fields = ['created_at', 'total_cost']
    ordering = ['-created_at']
    throttle_scope = 'purchases'


class PurchasePaymentViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only ViewSet for PurchasePayment
    
    list: Get all purchase payments
    retrieve: Get payment details
    """
    
    queryset = PurchasePayment.objects.select_related('purchase').all()
    serializer_class = PurchasePaymentSerializer
    permission_classes = [IsStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status', 'method']
    ordering_fields = ['payment_date', 'amount']
    ordering = ['-payment_date']
    throttle_scope = 'purchases'
