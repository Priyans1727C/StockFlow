# purchases/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PurchaseViewSet, PurchaseItemViewSet, PurchasePaymentViewSet

router = DefaultRouter()
router.register(r'purchases', PurchaseViewSet, basename='purchase')
router.register(r'purchase-items', PurchaseItemViewSet, basename='purchase-item')
router.register(r'payments', PurchasePaymentViewSet, basename='purchase-payment')

urlpatterns = [
    path('', include(router.urls)),
]
