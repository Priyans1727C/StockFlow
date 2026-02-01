"""
Product Services - Business logic for product management
"""
from django.db import transaction
from django.db.models import F, Q
from .models import Product, Stock, StockHistory


class ProductService:
    """Service for product-related operations"""

    @staticmethod
    @transaction.atomic
    def adjust_stock(product, change_type, quantity, notes=""):
        """
        Adjust product stock and create history record.
        
        Args:
            product: Product instance
            change_type: IN, OUT, ADJUSTMENT, or TRANSFER
            quantity: Amount to adjust
            notes: Optional notes for the adjustment
            
        Returns:
            StockHistory instance
        """
        if quantity <= 0:
            raise ValueError("Quantity must be positive")

        if change_type not in dict(StockHistory.TYPE_CHOICES):
            raise ValueError(f"Invalid change_type: {change_type}")

        stock = product.stock
        quantity_before = stock.quantity

        # Update stock based on type
        if change_type == StockHistory.IN:
            stock.quantity += quantity
        elif change_type == StockHistory.OUT:
            if stock.quantity < quantity:
                raise ValueError(f"Insufficient stock. Available: {stock.quantity}")
            stock.quantity -= quantity
        elif change_type == StockHistory.ADJUSTMENT:
            stock.quantity = quantity
        elif change_type == StockHistory.TRANSFER:
            # Transfer is used for inter-branch transfers
            stock.quantity -= quantity

        stock.save(update_fields=['quantity', 'updated_at'])

        # Record history
        history = StockHistory.objects.create(
            product=product,
            change_type=change_type,
            quantity=quantity,
            quantity_before=quantity_before,
            quantity_after=stock.quantity,
            notes=notes
        )

        return history

    @staticmethod
    def get_low_stock_products():
        """Get all products with low stock (below minimum_level)"""
        return Product.objects.filter(
            Q(stock__quantity__lte=F('stock__minimum_level')) &
            Q(is_active=True)
        ).select_related('category', 'brand', 'unit', 'stock')

    @staticmethod
    def get_reorder_needed_products():
        """Get all products that need reordering (below reorder_level)"""
        return Product.objects.filter(
            Q(stock__quantity__lte=F('stock__reorder_level')) &
            Q(is_active=True)
        ).select_related('category', 'brand', 'unit', 'stock')

    @staticmethod
    def calculate_inventory_value():
        """Calculate total inventory value (cost basis)"""
        from django.db.models import Sum, F
        result = Product.objects.filter(is_active=True).aggregate(
            total_value=Sum(F('stock__quantity') * F('cost_price'), output_field=F('cost_price').field)
        )
        return result['total_value'] or 0

    @staticmethod
    def get_stock_history_summary(product, limit=10):
        """Get recent stock history for a product"""
        return product.stock_history.all()[:limit]

    @staticmethod
    def check_stock_availability(product, quantity_needed):
        """Check if product has enough stock"""
        return product.stock.quantity >= quantity_needed


class CategoryService:
    """Service for category-related operations"""

    @staticmethod
    def get_category_products_count(category):
        """Get count of active products in category"""
        return category.products.filter(is_active=True).count()

    @staticmethod
    def get_category_inventory_value(category):
        """Get total inventory value for a category"""
        from django.db.models import Sum, F
        result = category.products.filter(is_active=True).aggregate(
            total_value=Sum(F('stock__quantity') * F('cost_price'), output_field=F('cost_price').field)
        )
        return result['total_value'] or 0


class StockService:
    """Service for stock-related operations"""

    @staticmethod
    @transaction.atomic
    def transfer_stock(from_product, to_product, quantity):
        """
        Transfer stock from one product to another (for multi-branch scenarios)
        """
        if quantity <= 0:
            raise ValueError("Quantity must be positive")

        if from_product.stock.quantity < quantity:
            raise ValueError(f"Insufficient stock in source. Available: {from_product.stock.quantity}")

        # Reduce from source
        ProductService.adjust_stock(from_product, StockHistory.TRANSFER, quantity, 
                                   f"Transfer to {to_product.name}")

        # Add to destination
        from_stock_before = to_product.stock.quantity
        to_product.stock.quantity += quantity
        to_product.stock.save(update_fields=['quantity', 'updated_at'])

        # Record transfer for destination
        StockHistory.objects.create(
            product=to_product,
            change_type=StockHistory.IN,
            quantity=quantity,
            quantity_before=from_stock_before,
            quantity_after=to_product.stock.quantity,
            notes=f"Transfer from {from_product.name}"
        )

    @staticmethod
    def get_stock_turnover_ratio(product):
        """
        Calculate stock turnover ratio (theoretical)
        Ratio = Annual Cost of Goods Sold / Average Inventory Value
        """
        if product.stock.quantity == 0:
            return 0
        avg_inventory_value = (product.cost_price * product.stock.quantity)
        return avg_inventory_value

    @staticmethod
    def forecast_stock_out_date(product):
        """
        Estimate when product stock will run out based on recent sales/usage
        (For future implementation with sales data)
        """
        # This is a placeholder for demand forecasting
        pass
