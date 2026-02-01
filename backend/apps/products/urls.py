from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CategoryViewSet, BrandViewSet, UnitViewSet, 
    ProductViewSet, StockViewSet, StockHistoryViewSet
)

app_name = 'products'

router = DefaultRouter()
router.register(r'categories', CategoryViewSet, basename='category')
router.register(r'brands', BrandViewSet, basename='brand')
router.register(r'units', UnitViewSet, basename='unit')
router.register(r'products', ProductViewSet, basename='product')
router.register(r'stock', StockViewSet, basename='stock')
router.register(r'stock-history', StockHistoryViewSet, basename='stock-history')

urlpatterns = [
    path('', include(router.urls)),
]
