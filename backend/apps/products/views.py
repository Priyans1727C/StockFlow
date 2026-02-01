from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.filters import SearchFilter, OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend
from django.db import transaction
from .models import Category, Brand, Unit, Product, Stock, StockHistory
from .serializers import (
    CategorySerializer, BrandSerializer, UnitSerializer, 
    ProductListSerializer, ProductDetailSerializer, ProductCreateUpdateSerializer,
    StockSerializer, StockHistorySerializer
)
from .permissions import IsStaffOrReadOnly, IsStaff


class CategoryViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Category management.
    - List: Everyone
    - Retrieve: Everyone
    - Create/Update/Delete: Staff/Admin
    """
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsStaffOrReadOnly]
    throttle_scope = "product_category"
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['name']
    ordering_fields = ['created_at', 'name']
    ordering = ['-created_at']


class BrandViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Brand management.
    - List: Everyone
    - Retrieve: Everyone
    - Create/Update/Delete: Staff/Admin
    """
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer
    permission_classes = [IsStaffOrReadOnly]
    throttle_scope = "product_brand"
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['name']
    ordering_fields = ['created_at', 'name']
    ordering = ['name']


class UnitViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Unit management.
    - List: Everyone
    - Retrieve: Everyone
    - Create/Update/Delete: Staff/Admin
    """
    queryset = Unit.objects.all()
    serializer_class = UnitSerializer
    permission_classes = [IsStaffOrReadOnly]
    throttle_scope = "product_unit"
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['name', 'symbol']
    ordering_fields = ['name']


class ProductViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Product management with full CRUD operations.
    - List: Everyone (filtered by is_active)
    - Retrieve: Everyone
    - Create/Update/Delete: Staff/Admin
    
    Features:
    - Filtering by category, brand, is_active
    - Search by name, sku, barcode
    - Stock management with history tracking
    """
    queryset = Product.objects.select_related('category', 'brand', 'unit').prefetch_related('stock')
    permission_classes = [IsStaffOrReadOnly]
    throttle_scope = "products"
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['category', 'brand', 'is_active']
    search_fields = ['name', 'sku', 'barcode']
    ordering_fields = ['name', 'selling_price', 'created_at']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action == 'list':
            return ProductListSerializer
        elif self.action in ['create', 'update', 'partial_update']:
            return ProductCreateUpdateSerializer
        return ProductDetailSerializer

    @transaction.atomic
    def perform_create(self, serializer):
        product = serializer.save()
        # Stock is created automatically via model's create method

    @action(detail=True, methods=['post'], permission_classes=[IsStaff], throttle_scope="stock_management")
    def adjust_stock(self, request, pk=None):
        """
        Adjust product stock.
        Expected data: {"quantity": 10, "change_type": "IN", "notes": "..."}
        """
        product = self.get_object()
        data = request.data

        change_type = data.get('change_type')
        quantity = data.get('quantity')
        notes = data.get('notes', '')

        if not change_type or not quantity:
            return Response(
                {"error": "change_type and quantity are required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            quantity = int(quantity)
            if quantity <= 0:
                raise ValueError("Quantity must be positive")
        except (ValueError, TypeError):
            return Response(
                {"error": "quantity must be a positive integer"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if change_type not in dict(StockHistory.TYPE_CHOICES):
            return Response(
                {"error": f"Invalid change_type. Must be one of: {', '.join(dict(StockHistory.TYPE_CHOICES).keys())}"},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            with transaction.atomic():
                stock = product.stock
                quantity_before = stock.quantity

                # Update stock based on type
                if change_type == StockHistory.IN:
                    stock.quantity += quantity
                elif change_type == StockHistory.OUT:
                    if stock.quantity < quantity:
                        return Response(
                            {"error": f"Insufficient stock. Available: {stock.quantity}"},
                            status=status.HTTP_400_BAD_REQUEST
                        )
                    stock.quantity -= quantity
                elif change_type == StockHistory.ADJUSTMENT:
                    stock.quantity = quantity

                stock.save(update_fields=['quantity', 'updated_at'])

                # Record history
                StockHistory.objects.create(
                    product=product,
                    change_type=change_type,
                    quantity=quantity,
                    quantity_before=quantity_before,
                    quantity_after=stock.quantity,
                    notes=notes
                )

            return Response(
                {
                    "message": f"Stock adjusted successfully",
                    "product": ProductDetailSerializer(product).data
                },
                status=status.HTTP_200_OK
            )
        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=True, methods=['get'], throttle_scope="products")
    def stock_history(self, request, pk=None):
        """Get stock history for a product"""
        product = self.get_object()
        history = product.stock_history.all()

        # Pagination
        page = self.paginate_queryset(history)
        if page is not None:
            serializer = StockHistorySerializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = StockHistorySerializer(history, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], throttle_scope="products")
    def low_stock(self, request):
        """Get products with low stock"""
        from django.db.models import F, Q
        products = self.get_queryset().filter(
            Q(stock__quantity__lte=F('stock__minimum_level')) &
            Q(is_active=True)
        )

        page = self.paginate_queryset(products)
        if page is not None:
            serializer = ProductListSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = ProductListSerializer(products, many=True)
        return Response(serializer.data)


class StockViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ReadOnly ViewSet for Stock information.
    Use ProductViewSet.adjust_stock() to modify stock.
    """
    queryset = Stock.objects.select_related('product')
    serializer_class = StockSerializer
    throttle_scope = "products"
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['product__is_active']
    ordering_fields = ['quantity', 'updated_at']
    ordering = ['quantity']


class StockHistoryViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ReadOnly ViewSet for Stock History tracking.
    """
    queryset = StockHistory.objects.select_related('product')
    serializer_class = StockHistorySerializer
    throttle_scope = "stock_history"
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['product', 'change_type']
    ordering_fields = ['created_at']
    ordering = ['-created_at']
