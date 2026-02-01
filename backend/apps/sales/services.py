"""
Sales Services - Business logic for sales management
"""
from django.db import transaction
from django.db.models import Sum, F, DecimalField
from .models import Sale, SaleItem, Payment
from apps.products.services import ProductService


class SalesService:
    """Service for sales-related operations"""

    @staticmethod
    @transaction.atomic
    def create_sale(user, items_data, discount=0, payment_mode='CASH', transaction_id=''):
        """
        Create a complete sale with items and payment.
        
        Args:
            user: User creating the sale
            items_data: List of {'product': Product, 'quantity': int, 'unit_price': Decimal}
            discount: Discount amount
            payment_mode: CASH, UPI, or CARD
            transaction_id: Transaction reference (optional)
            
        Returns:
            Sale instance
        """
        if not items_data:
            raise ValueError("At least one item required")

        # Calculate totals
        subtotal = sum(item['quantity'] * item['unit_price'] for item in items_data)
        
        # Calculate tax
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

        # Create sale items and reduce stock
        for item_data in items_data:
            SaleItem.objects.create(
                sale=sale,
                **item_data
            )
            
            # Reduce inventory
            product = item_data['product']
            ProductService.adjust_stock(
                product=product,
                change_type='OUT',
                quantity=item_data['quantity'],
                notes=f"Sale {sale.invoice_no}"
            )

        # Create payment record
        Payment.objects.create(
            sale=sale,
            method=payment_mode,
            amount=total_amount,
            transaction_id=transaction_id,
            status='SUCCESS'
        )

        return sale

    @staticmethod
    @transaction.atomic
    def cancel_sale(sale):
        """
        Cancel a sale and restore stock.
        
        Args:
            sale: Sale instance to cancel
        """
        if sale.status == 'CANCELLED':
            raise ValueError("Sale is already cancelled")

        # Restore stock for each item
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

    @staticmethod
    def get_sale_profit(sale):
        """Calculate profit for a sale"""
        profit = 0
        for item in sale.items.all():
            profit += (item.unit_price - item.product.cost_price) * item.quantity
        return profit

    @staticmethod
    def get_profit_margin_percent(sale):
        """Calculate profit margin percentage"""
        if sale.total_amount == 0:
            return 0
        profit = SalesService.get_sale_profit(sale)
        return (profit / sale.total_amount) * 100


class SalesAnalyticsService:
    """Service for sales analytics and reporting"""

    @staticmethod
    def get_sales_summary(start_date=None, end_date=None):
        """Get sales summary statistics"""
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
        )

        count = stats['count'] or 0
        total_sales = stats['total_sales'] or 0
        
        return {
            'total_sales': total_sales,
            'total_items_sold': stats['total_items'] or 0,
            'total_tax_collected': stats['total_tax'] or 0,
            'total_discount_given': stats['total_discount'] or 0,
            'number_of_sales': count,
            'average_sale_value': total_sales / count if count > 0 else 0,
        }

    @staticmethod
    def get_payment_method_summary():
        """Get payment breakdown by method"""
        return Payment.objects.values('method').annotate(
            total=Sum('amount', output_field=DecimalField()),
            count=Sum(1)
        ).order_by('-total')

    @staticmethod
    def get_top_selling_products(limit=10):
        """Get top selling products"""
        from apps.products.models import Product
        return Product.objects.filter(
            sale_items__isnull=False
        ).annotate(
            total_sold=Sum('sale_items__quantity'),
            total_revenue=Sum('sale_items__total_price', output_field=DecimalField())
        ).order_by('-total_sold')[:limit]

    @staticmethod
    def get_user_sales_performance(user):
        """Get sales performance for a user/staff member"""
        sales = Sale.objects.filter(user=user, status='PAID')
        
        stats = sales.aggregate(
            total_sales=Sum('total_amount', output_field=DecimalField()),
            total_items=Sum('items__quantity'),
            total_tax=Sum('tax_amount', output_field=DecimalField()),
            count=Sum(1),
        )

        count = stats['count'] or 0
        total_sales = stats['total_sales'] or 0

        return {
            'user': user.email,
            'total_sales': total_sales,
            'items_sold': stats['total_items'] or 0,
            'number_of_sales': count,
            'average_sale_value': total_sales / count if count > 0 else 0,
        }
