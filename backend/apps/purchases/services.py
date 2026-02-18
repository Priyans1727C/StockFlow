# purchases/services.py
from django.db import transaction
from django.db.models import Sum, Count, Avg, Q
from django.utils import timezone
from datetime import timedelta
from decimal import Decimal

from .models import Purchase, PurchaseItem, PurchasePayment
from apps.products.services import ProductService


class PurchaseService:
    """
    Business logic for purchase operations
    Handles stock integration and purchase workflows
    """
    
    @staticmethod
    @transaction.atomic
    def create_purchase(purchase_data, items_data, user):
        """
        Create a new purchase and update stock automatically
        
        Args:
            purchase_data: Dictionary with purchase details
            items_data: List of dictionaries with item details
            user: User creating the purchase
        
        Returns:
            Purchase object
        """
        # Create purchase
        purchase = Purchase.objects.create(
            user=user,
            **purchase_data
        )
        
        # Create items and update stock
        subtotal = Decimal('0.00')
        for item_data in items_data:
            product = item_data['product']
            quantity = item_data['quantity']
            unit_cost = item_data['unit_cost']
            
            # Create purchase item
            item = PurchaseItem.objects.create(
                purchase=purchase,
                product=product,
                quantity=quantity,
                unit_cost=unit_cost,
                notes=item_data.get('notes', '')
            )
            
            subtotal += item.total_cost
            
            # Update stock using ProductService
            ProductService.adjust_stock(
                product=product,
                quantity=quantity,
                operation_type='IN',
                reference=f"Purchase {purchase.invoice_no}",
                user=user
            )
        
        # Update purchase totals
        purchase.subtotal = subtotal
        purchase.total_amount = (
            subtotal + 
            purchase.tax_amount - 
            purchase.discount
        )
        purchase.save()
        
        return purchase
    
    @staticmethod
    @transaction.atomic
    def cancel_purchase(purchase):
        """
        Cancel a purchase and restore stock
        
        Args:
            purchase: Purchase object to cancel
        
        Returns:
            Updated Purchase object
        """
        if purchase.status == Purchase.Status.CANCELLED:
            raise ValueError("Purchase is already cancelled")
        
        # Restore stock for each item
        for item in purchase.items.all():
            ProductService.adjust_stock(
                product=item.product,
                quantity=item.quantity,
                operation_type='OUT',
                reference=f"Purchase {purchase.invoice_no} cancelled",
                user=purchase.user
            )
        
        # Update purchase status
        purchase.status = Purchase.Status.CANCELLED
        purchase.save()
        
        # Update payment status if exists
        if hasattr(purchase, 'payment'):
            purchase.payment.status = PurchasePayment.PaymentStatus.FAILED
            purchase.payment.notes = f"Purchase cancelled on {timezone.now()}"
            purchase.payment.save()
        
        return purchase
    
    @staticmethod
    def get_purchase_stats(supplier_id=None, start_date=None, end_date=None):
        """
        Get purchase statistics
        
        Args:
            supplier_id: Optional supplier ID to filter by
            start_date: Optional start date
            end_date: Optional end date
        
        Returns:
            Dictionary with purchase statistics
        """
        queryset = Purchase.objects.filter(
            status__in=[Purchase.Status.PAID, Purchase.Status.PARTIAL]
        )
        
        if supplier_id:
            queryset = queryset.filter(supplier_id=supplier_id)
        
        if start_date:
            queryset = queryset.filter(purchase_date__gte=start_date)
        
        if end_date:
            queryset = queryset.filter(purchase_date__lte=end_date)
        
        stats = queryset.aggregate(
            total_purchases=Count('id'),
            total_amount=Sum('total_amount'),
            average_amount=Avg('total_amount'),
            total_items=Sum('items__quantity')
        )
        
        return {
            'total_purchases': stats['total_purchases'] or 0,
            'total_amount': stats['total_amount'] or Decimal('0.00'),
            'average_amount': stats['average_amount'] or Decimal('0.00'),
            'total_items': stats['total_items'] or 0
        }
    
    @staticmethod
    def get_pending_payments():
        """
        Get purchases with pending or partial payments
        
        Returns:
            QuerySet of Purchase objects
        """
        return Purchase.objects.filter(
            Q(status=Purchase.Status.PENDING) |
            Q(status=Purchase.Status.PARTIAL)
        ).select_related('supplier', 'user').order_by('-purchase_date')
    
    @staticmethod
    def get_top_suppliers(limit=10, start_date=None, end_date=None):
        """
        Get top suppliers by purchase amount
        
        Args:
            limit: Number of suppliers to return
            start_date: Optional start date
            end_date: Optional end date
        
        Returns:
            List of dictionaries with supplier data
        """
        from apps.suppliers.models import Supplier
        
        queryset = Supplier.objects.filter(
            purchases__status__in=[Purchase.Status.PAID, Purchase.Status.PARTIAL]
        )
        
        if start_date:
            queryset = queryset.filter(purchases__purchase_date__gte=start_date)
        
        if end_date:
            queryset = queryset.filter(purchases__purchase_date__lte=end_date)
        
        suppliers = queryset.annotate(
            total_amount=Sum('purchases__total_amount'),
            total_purchases=Count('purchases')
        ).order_by('-total_amount')[:limit]
        
        return [
            {
                'id': supplier.id,
                'name': supplier.name,
                'total_amount': supplier.total_amount,
                'total_purchases': supplier.total_purchases
            }
            for supplier in suppliers
        ]


class PurchaseAnalyticsService:
    """Service for purchase analytics and reporting"""
    
    @staticmethod
    def get_monthly_purchase_summary(year=None, month=None):
        """
        Get purchase summary for a specific month
        
        Args:
            year: Year (defaults to current year)
            month: Month (defaults to current month)
        
        Returns:
            Dictionary with monthly summary
        """
        if not year:
            year = timezone.now().year
        if not month:
            month = timezone.now().month
        
        purchases = Purchase.objects.filter(
            purchase_date__year=year,
            purchase_date__month=month,
            status__in=[Purchase.Status.PAID, Purchase.Status.PARTIAL]
        )
        
        summary = purchases.aggregate(
            total_purchases=Count('id'),
            total_amount=Sum('total_amount'),
            total_items=Sum('items__quantity'),
            average_amount=Avg('total_amount')
        )
        
        return {
            'year': year,
            'month': month,
            'total_purchases': summary['total_purchases'] or 0,
            'total_amount': summary['total_amount'] or Decimal('0.00'),
            'total_items': summary['total_items'] or 0,
            'average_amount': summary['average_amount'] or Decimal('0.00')
        }
    
    @staticmethod
    def get_most_purchased_products(limit=10, days=30):
        """
        Get most frequently purchased products
        
        Args:
            limit: Number of products to return
            days: Number of days to look back
        
        Returns:
            List of dictionaries with product data
        """
        from apps.products.models import Product
        
        start_date = timezone.now() - timedelta(days=days)
        
        products = Product.objects.filter(
            purchase_items__purchase__purchase_date__gte=start_date,
            purchase_items__purchase__status__in=[
                Purchase.Status.PAID,
                Purchase.Status.PARTIAL
            ]
        ).annotate(
            total_quantity=Sum('purchase_items__quantity'),
            total_purchases=Count('purchase_items'),
            total_cost=Sum('purchase_items__total_cost')
        ).order_by('-total_quantity')[:limit]
        
        return [
            {
                'id': product.id,
                'name': product.name,
                'sku': product.sku,
                'total_quantity': product.total_quantity,
                'total_purchases': product.total_purchases,
                'total_cost': product.total_cost
            }
            for product in products
        ]
    
    @staticmethod
    def get_payment_method_breakdown(start_date=None, end_date=None):
        """
        Get breakdown of purchases by payment method
        
        Args:
            start_date: Optional start date
            end_date: Optional end date
        
        Returns:
            Dictionary with payment method breakdown
        """
        queryset = Purchase.objects.filter(
            status__in=[Purchase.Status.PAID, Purchase.Status.PARTIAL]
        )
        
        if start_date:
            queryset = queryset.filter(purchase_date__gte=start_date)
        
        if end_date:
            queryset = queryset.filter(purchase_date__lte=end_date)
        
        breakdown = {}
        for method, label in Purchase.PaymentMode.choices:
            stats = queryset.filter(payment_mode=method).aggregate(
                count=Count('id'),
                total=Sum('total_amount')
            )
            
            breakdown[method] = {
                'label': label,
                'count': stats['count'] or 0,
                'total_amount': stats['total'] or Decimal('0.00')
            }
        
        return breakdown
