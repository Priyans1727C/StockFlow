from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Sum, Count, F, DecimalField, Avg
from django.utils import timezone
from datetime import timedelta
from decimal import Decimal

from apps.products.models import Product, Stock
from apps.sales.models import Sale, SaleItem
from apps.purchases.models import Purchase, PurchaseItem
from apps.suppliers.models import Supplier


class DashboardView(APIView):
    """Get dashboard KPI data"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        timeframe = request.query_params.get('timeframe', 'last_30_days')
        
        # Calculate date range
        today = timezone.now()
        month_start = today.replace(day=1)
        
        if timeframe == 'last_7_days':
            start_date = today - timedelta(days=7)
        elif timeframe == 'last_90_days':
            start_date = today - timedelta(days=90)
        elif timeframe == 'this_year':
            start_date = today.replace(month=1, day=1)
        else:  # last_30_days
            start_date = today - timedelta(days=30)
        
        # Revenue (MTD) - filter by PAID status (actual revenue collected)
        current_revenue = Sale.objects.filter(
            status='PAID',
            created_at__gte=month_start
        ).aggregate(total=Sum('total_amount', output_field=DecimalField()))['total'] or 0
        
        # Previous month revenue
        prev_month_start = (month_start - timedelta(days=1)).replace(day=1)
        prev_month_end = month_start - timedelta(days=1)
        prev_revenue = Sale.objects.filter(
            status='PAID',
            created_at__gte=prev_month_start,
            created_at__lte=prev_month_end
        ).aggregate(total=Sum('total_amount', output_field=DecimalField()))['total'] or 0
        
        revenue_change = 0
        if prev_revenue:
            revenue_change = ((float(current_revenue) - float(prev_revenue)) / float(prev_revenue)) * 100
        
        # Expenses (MTD) - filter by PAID status (actual expenses incurred)
        current_expenses = Purchase.objects.filter(
            status='PAID',
            created_at__gte=month_start
        ).aggregate(total=Sum('total_amount', output_field=DecimalField()))['total'] or 0
        
        prev_expenses = Purchase.objects.filter(
            status='PAID',
            created_at__gte=prev_month_start,
            created_at__lte=prev_month_end
        ).aggregate(total=Sum('total_amount', output_field=DecimalField()))['total'] or 0
        
        expenses_change = 0
        if prev_expenses:
            expenses_change = ((float(current_expenses) - float(prev_expenses)) / float(prev_expenses)) * 100
        
        # Profit Margin - calculate from actual revenue and expenses (cost of goods sold)
        profit_margin = 0
        if current_revenue:
            # Calculate actual cost of goods sold (COGS)
            cogs = SaleItem.objects.filter(
                sale__status='PAID',
                sale__created_at__gte=month_start
            ).aggregate(
                total_cost=Sum(F('quantity') * F('product__cost_price'), output_field=DecimalField())
            )['total_cost'] or 0
            
            profit = float(current_revenue) - float(cogs)
            profit_margin = (profit / float(current_revenue)) * 100
        
        prev_profit_margin = 0
        if prev_revenue:
            prev_cogs = SaleItem.objects.filter(
                sale__status='PAID',
                sale__created_at__gte=prev_month_start,
                sale__created_at__lte=prev_month_end
            ).aggregate(
                total_cost=Sum(F('quantity') * F('product__cost_price'), output_field=DecimalField())
            )['total_cost'] or 0
            
            prev_profit = float(prev_revenue) - float(prev_cogs)
            prev_profit_margin = (prev_profit / float(prev_revenue)) * 100
        
        profit_margin_change = profit_margin - prev_profit_margin
        
        # Inventory Turnover - count all items sold (PAID only)
        total_sales_qty = SaleItem.objects.filter(
            sale__status='PAID'
        ).aggregate(
            total=Sum('quantity')
        )['total'] or 0
        
        avg_inventory = Stock.objects.aggregate(
            avg=Avg('quantity')
        )['avg'] or 1
        
        inventory_turnover = total_sales_qty / avg_inventory if avg_inventory else 0
        
        return Response({
            'revenue_mtd': float(current_revenue),
            'revenue_change': round(revenue_change, 1),
            'expenses_mtd': float(current_expenses),
            'expenses_change': round(expenses_change, 1),
            'profit_margin': round(profit_margin, 1),
            'profit_margin_change': round(profit_margin_change, 1),
            'inventory_turnover': round(inventory_turnover, 1),
            'industry_avg': 5.2,
        })


class RevenueTrendView(APIView):
    """Get monthly revenue trend"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        timeframe = request.query_params.get('timeframe', 'last_30_days')
        
        if timeframe == 'last_7_days':
            days = 7
        elif timeframe == 'last_90_days':
            days = 90
        else:
            days = 30
        
        today = timezone.now()
        trend_data = []
        
        for i in range(days, 0, -1):
            date = today - timedelta(days=i)
            revenue = Sale.objects.filter(
                status='PAID',
                created_at__date=date.date()
            ).aggregate(total=Sum('total_amount', output_field=DecimalField()))['total'] or 0
            
            trend_data.append({
                'date': date.date().isoformat(),
                'revenue': float(revenue),
            })
        
        return Response(trend_data)


class PurchaseTrendView(APIView):
    """Get monthly purchase trend"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        timeframe = request.query_params.get('timeframe', 'last_30_days')
        
        if timeframe == 'last_7_days':
            days = 7
        elif timeframe == 'last_90_days':
            days = 90
        else:
            days = 30
        
        today = timezone.now()
        trend_data = []
        
        for i in range(days, 0, -1):
            date = today - timedelta(days=i)
            spending = Purchase.objects.filter(
                status='PAID',
                created_at__date=date.date()
            ).aggregate(total=Sum('total_amount', output_field=DecimalField()))['total'] or 0
            
            trend_data.append({
                'date': date.date().isoformat(),
                'spending': float(spending),
            })
        
        return Response(trend_data)


class TopProductsView(APIView):
    """Get top selling products"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        timeframe = request.query_params.get('timeframe', 'last_30_days')
        
        if timeframe == 'last_7_days':
            start_date = timezone.now() - timedelta(days=7)
        elif timeframe == 'last_90_days':
            start_date = timezone.now() - timedelta(days=90)
        elif timeframe == 'this_year':
            start_date = timezone.now().replace(month=1, day=1)
        else:
            start_date = timezone.now() - timedelta(days=30)
        
        products = SaleItem.objects.filter(
            created_at__gte=start_date
        ).values('product__id', 'product__name').annotate(
            units_sold=Sum('quantity'),
            total_revenue=Sum(F('quantity') * F('unit_price'), output_field=DecimalField())
        ).order_by('-total_revenue')[:5]
        
        result = [
            {
                'id': p['product__id'],
                'name': p['product__name'],
                'units_sold': p['units_sold'],
                'total_revenue': float(p['total_revenue'] or 0),
            }
            for p in products
        ]
        
        return Response(result)


class TopSuppliersView(APIView):
    """Get top suppliers by volume"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        timeframe = request.query_params.get('timeframe', 'last_30_days')
        
        if timeframe == 'last_7_days':
            start_date = timezone.now() - timedelta(days=7)
        elif timeframe == 'last_90_days':
            start_date = timezone.now() - timedelta(days=90)
        elif timeframe == 'this_year':
            start_date = timezone.now().replace(month=1, day=1)
        else:
            start_date = timezone.now() - timedelta(days=30)
        
        suppliers = Purchase.objects.filter(
            created_at__gte=start_date
        ).values('supplier__id', 'supplier__name').annotate(
            total_orders=Count('id'),
            total_spent=Sum('total_amount', output_field=DecimalField())
        ).order_by('-total_spent')[:5]
        
        result = [
            {
                'id': s['supplier__id'],
                'name': s['supplier__name'],
                'total_orders': s['total_orders'],
                'total_spent': float(s['total_spent'] or 0),
            }
            for s in suppliers
        ]
        
        return Response(result)


class InventoryValuationView(APIView):
    """Get inventory valuation by category"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from apps.products.models import Category
        
        categories = Stock.objects.values('product__category__id', 'product__category__name').annotate(
            total_quantity=Sum('quantity'),
            total_value=Sum(F('quantity') * F('product__cost_price'), output_field=DecimalField())
        )
        
        result = [
            {
                'category_id': c['product__category__id'],
                'category_name': c['product__category__name'],
                'total_quantity': c['total_quantity'] or 0,
                'total_value': float(c['total_value'] or 0),
            }
            for c in categories
        ]
        
        return Response(result)


class LowStockAlertView(APIView):
    """Get products below reorder level"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        products = Stock.objects.filter(
            quantity__lte=F('reorder_level')
        ).select_related('product').values(
            'product__id', 'product__name', 'product__sku', 'quantity', 'reorder_level'
        ).order_by('quantity')[:10]
        
        result = [
            {
                'product_id': p['product__id'],
                'product_name': p['product__name'],
                'sku': p['product__sku'],
                'current_stock': p['quantity'],
                'reorder_level': p['reorder_level'],
            }
            for p in products
        ]
        
        return Response(result)


class DashboardStatsView(APIView):
    """Get dashboard stats for cards"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        today = timezone.now()
        month_start = today.replace(day=1)
        
        # Total products
        total_products = Product.objects.filter(is_active=True).count()
        
        # Low stock items
        low_stock_count = Stock.objects.filter(
            quantity__lte=F('reorder_level')
        ).count()
        
        # Monthly purchases
        current_purchases = Purchase.objects.filter(
            created_at__gte=month_start
        ).aggregate(total=Sum('total_amount', output_field=DecimalField()))['total'] or 0
        
        prev_month_start = (month_start - timedelta(days=1)).replace(day=1)
        prev_month_end = month_start - timedelta(days=1)
        prev_purchases = Purchase.objects.filter(
            created_at__gte=prev_month_start,
            created_at__lte=prev_month_end
        ).aggregate(total=Sum('total_amount', output_field=DecimalField()))['total'] or 0
        
        purchases_change = 0
        if prev_purchases:
            purchases_change = ((float(current_purchases) - float(prev_purchases)) / float(prev_purchases)) * 100
        
        # Monthly sales
        current_sales = Sale.objects.filter(
            status='COMPLETED',
            created_at__gte=month_start
        ).aggregate(total=Sum('total_amount', output_field=DecimalField()))['total'] or 0
        
        prev_sales = Sale.objects.filter(
            status='COMPLETED',
            created_at__gte=prev_month_start,
            created_at__lte=prev_month_end
        ).aggregate(total=Sum('total_amount', output_field=DecimalField()))['total'] or 0
        
        sales_change = 0
        if prev_sales:
            sales_change = ((float(current_sales) - float(prev_sales)) / float(prev_sales)) * 100
        
        return Response({
            'stats': [
                {
                    'title': 'Total Products',
                    'value': total_products,
                    'change': '+6.2%',
                    'trend': 'up'
                },
                {
                    'title': 'Low Stock Items',
                    'value': low_stock_count,
                    'change': f'+{low_stock_count}',
                    'trend': 'down'
                },
                {
                    'title': 'Monthly Purchases',
                    'value': float(current_purchases),
                    'change': f'{purchases_change:+.1f}%',
                    'trend': 'up' if purchases_change >= 0 else 'down'
                },
                {
                    'title': 'Monthly Sales',
                    'value': float(current_sales),
                    'change': f'{sales_change:+.1f}%',
                    'trend': 'up' if sales_change >= 0 else 'down'
                },
            ]
        })


class InventoryValueView(APIView):
    """Get total inventory value"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        total_value = Stock.objects.aggregate(
            total=Sum(F('quantity') * F('product__cost_price'), output_field=DecimalField())
        )['total'] or 0
        
        # By category
        by_category = Stock.objects.values('product__category__name').annotate(
            total=Sum(F('quantity') * F('product__cost_price'), output_field=DecimalField())
        ).order_by('-total')
        
        return Response({
            'total': float(total_value),
            'by_category': [
                {'category': c['product__category__name'], 'value': float(c['total'] or 0)}
                for c in by_category
            ]
        })


class InventoryStatusView(APIView):
    """Get inventory status for products"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        stocks = Stock.objects.select_related(
            'product', 'product__brand', 'product__category'
        ).values(
            'product__id', 'product__name', 'product__sku', 'product__brand__name',
            'product__category__name', 'quantity', 'reorder_level'
        )[:50]
        
        def get_status(quantity, reorder_level):
            if quantity == 0:
                return 'OutOfStock'
            elif quantity <= reorder_level:
                return 'LowStock'
            return 'InStock'
        
        result = [
            {
                'id': s['product__id'],
                'sku': s['product__sku'],
                'name': s['product__name'],
                'brand': s['product__brand__name'] or 'N/A',
                'category': s['product__category__name'] or 'N/A',
                'stock': s['quantity'],
                'reorder_level': s['reorder_level'],
                'status': get_status(s['quantity'], s['reorder_level']),
            }
            for s in stocks
        ]
        
        return Response(result)


class RecentActivityView(APIView):
    """Get recent activity from purchases and sales"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        activities = []
        
        # Recent purchases
        recent_purchases = Purchase.objects.values(
            'id', 'po_number', 'total_amount', 'created_at'
        ).order_by('-created_at')[:3]
        
        for purchase in recent_purchases:
            activities.append({
                'id': f'purchase_{purchase["id"]}',
                'icon': '🧾',
                'title': f'New purchase order {purchase["po_number"] or "PO"}',
                'subtitle': f'${purchase["total_amount"]:.0f}',
                'time': self._time_ago(purchase['created_at']),
            })
        
        # Recent sales
        recent_sales = Sale.objects.values(
            'id', 'so_number', 'total_amount', 'created_at'
        ).order_by('-created_at')[:3]
        
        for sale in recent_sales:
            activities.append({
                'id': f'sale_{sale["id"]}',
                'icon': '✅',
                'title': f'Sales order completed {sale["so_number"] or "SO"}',
                'subtitle': f'${sale["total_amount"]:.0f}',
                'time': self._time_ago(sale['created_at']),
            })
        
        return Response(sorted(activities, key=lambda x: x['id'], reverse=True)[:5])
    
    @staticmethod
    def _time_ago(dt):
        """Convert datetime to 'time ago' format"""
        now = timezone.now()
        diff = now - dt
        
        if diff.total_seconds() < 60:
            return 'Just now'
        elif diff.total_seconds() < 3600:
            mins = int(diff.total_seconds() / 60)
            return f'{mins} min ago'
        elif diff.total_seconds() < 86400:
            hours = int(diff.total_seconds() / 3600)
            return f'{hours} hr ago'
        else:
            days = diff.days
            return f'{days} day ago'


class LowStockAlertsView(APIView):
    """Get low stock alerts"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        products = Stock.objects.filter(
            quantity__lte=F('reorder_level')
        ).select_related('product').values(
            'product__id', 'product__name', 'product__sku', 'quantity', 'reorder_level'
        ).order_by('quantity')[:10]
        
        result = [
            {
                'id': p['product__id'],
                'sku': p['product__sku'],
                'name': p['product__name'],
                'stock': p['quantity'],
                'reorder_level': p['reorder_level'],
            }
            for p in products
        ]
        
        return Response(result)
