from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.filters import SearchFilter, OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend
from django.db import transaction
from django.db.models import Sum, F, DecimalField
from .models import Sale, SaleItem, Payment
from .serializers import (
    SaleListSerializer, SaleDetailSerializer, SaleCreateSerializer,
    SaleItemSerializer, PaymentSerializer
)


class SaleViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Sales management.
    - List: Staff/Admin only
    - Create: Staff/Admin only  
    - Update/Delete: Staff/Admin only
    
    Features:
    - Automatic stock reduction on sale creation
    - Invoice number auto-generation
    - Payment tracking
    - Profit calculation
    """
    queryset = Sale.objects.select_related('user', 'payment').prefetch_related('items')
    permission_classes = [IsAuthenticated]
    throttle_scope = "sales"
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['status', 'payment_mode', 'user']
    search_fields = ['invoice_no', 'user__email']
    ordering_fields = ['total_amount', 'created_at']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action == 'list':
            return SaleListSerializer
        elif self.action == 'create':
            return SaleCreateSerializer
        return SaleDetailSerializer

    def get_queryset(self):
        """Filter sales based on user role"""
        user = self.request.user
        if user.role in ['ADMIN', 'STAFF']:
            return self.queryset
        # Non-staff can view their own sales only (if needed in future)
        return self.queryset.filter(user=user)

    def create(self, request, *args, **kwargs):
        """Create a new sale with items"""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        try:
            sale = serializer.save()
            output_serializer = SaleDetailSerializer(sale)
            return Response(output_serializer.data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=True, methods=['post'], throttle_scope="sales")
    def cancel_sale(self, request, pk=None):
        """Cancel a sale and restore stock"""
        sale = self.get_object()

        if sale.status == 'CANCELLED':
            return Response(
                {"error": "Sale is already cancelled"},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            with transaction.atomic():
                # Restore stock
                from apps.products.services import ProductService
                for item in sale.items.all():
                    ProductService.adjust_stock(
                        product=item.product,
                        change_type='IN',
                        quantity=item.quantity,
                        notes=f"Cancellation of sale {sale.invoice_no}"
                    )

                # Update sale status
                sale.status = 'CANCELLED'
                sale.save(update_fields=['status'])

            return Response(
                {
                    "message": f"Sale {sale.invoice_no} cancelled successfully",
                    "sale": SaleDetailSerializer(sale).data
                },
                status=status.HTTP_200_OK
            )
        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=False, methods=['get'], throttle_scope="sales")
    def stats(self, request):
        """Get sales statistics for dashboard"""
        from django.utils import timezone
        from datetime import timedelta
        
        today = timezone.now()
        month_start = today.replace(day=1)
        
        # This month's sales
        this_month = Sale.objects.filter(
            status='PAID',
            created_at__gte=month_start
        ).aggregate(total=Sum('total_amount', output_field=DecimalField()))['total'] or 0
        
        # Pending orders
        pending_orders = Sale.objects.filter(status='PENDING').count()
        
        # Total orders
        total_orders = Sale.objects.count()
        
        # Average order value
        avg_order_value = Sale.objects.aggregate(
            avg=Sum('total_amount', output_field=DecimalField()) / Sum(1, output_field=DecimalField())
        )['avg'] or 0
        
        return Response({
            'this_month': float(this_month),
            'pending_orders': pending_orders,
            'total_orders': total_orders,
            'avg_order_value': float(avg_order_value),
        })

    @action(detail=False, methods=['get'], throttle_scope="sales")
    def sales_summary(self, request):
        """Get sales summary statistics"""
        from django.db.models import Q
        
        # Filter by date range if provided
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')

        queryset = Sale.objects.filter(status='PAID')
        
        if start_date:
            queryset = queryset.filter(created_at__gte=start_date)
        if end_date:
            queryset = queryset.filter(created_at__lte=end_date)

        stats = queryset.aggregate(
            total_sales=Sum('total_amount', output_field=DecimalField()),
            total_items=Sum('items__quantity'),
            total_tax=Sum('tax_amount', output_field=DecimalField()),
            total_discount=Sum('discount', output_field=DecimalField()),
            count=Sum(1),
            avg_sale=Sum('total_amount', output_field=DecimalField()) / Sum(1, output_field=DecimalField())
        )

        return Response({
            "total_sales": stats['total_sales'] or 0,
            "total_items_sold": stats['total_items'] or 0,
            "total_tax_collected": stats['total_tax'] or 0,
            "total_discount_given": stats['total_discount'] or 0,
            "number_of_sales": stats['count'] or 0,
            "average_sale_value": stats['avg_sale'] or 0,
        })

    @action(detail=True, methods=['get'], throttle_scope="sales")
    def profit_details(self, request, pk=None):
        """Get profit breakdown for a sale"""
        sale = self.get_object()
        
        items_profit = []
        total_profit = 0

        for item in sale.items.all():
            profit = (item.unit_price - item.product.cost_price) * item.quantity
            total_profit += profit
            items_profit.append({
                "product": item.product.name,
                "sku": item.product.sku,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "cost_price": item.product.cost_price,
                "profit": float(profit)
            })

        return Response({
            "invoice_no": sale.invoice_no,
            "total_profit": float(total_profit),
            "total_revenue": float(sale.total_amount),
            "profit_margin_percent": float((total_profit / sale.total_amount * 100) if sale.total_amount else 0),
            "items": items_profit
        })


class SaleItemViewSet(viewsets.ReadOnlyModelViewSet):
    """ReadOnly ViewSet for Sale Items"""
    queryset = SaleItem.objects.select_related('sale', 'product')
    serializer_class = SaleItemSerializer
    throttle_scope = "sales"
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['sale', 'product']
    ordering_fields = ['created_at', 'total_price']
    ordering = ['-created_at']


class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    """ReadOnly ViewSet for Payment tracking"""
    queryset = Payment.objects.select_related('sale')
    serializer_class = PaymentSerializer
    throttle_scope = "sales"
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['status', 'method']
    ordering_fields = ['created_at', 'amount']
    ordering = ['-created_at']

    @action(detail=False, methods=['get'], throttle_scope="sales")
    def payment_summary(self, request):
        """Get payment summary by method"""
        summary = Payment.objects.values('method').annotate(
            total=Sum('amount', output_field=DecimalField()),
            count=Sum(1)
        ).order_by('-total')

        return Response(summary)

