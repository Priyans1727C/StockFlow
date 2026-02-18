from django.urls import path
from . import views

app_name = 'reports'

urlpatterns = [
    # Reports endpoints
    path('dashboard/', views.DashboardView.as_view(), name='dashboard'),
    path('revenue-trend/', views.RevenueTrendView.as_view(), name='revenue-trend'),
    path('purchase-trend/', views.PurchaseTrendView.as_view(), name='purchase-trend'),
    path('top-products/', views.TopProductsView.as_view(), name='top-products'),
    path('top-suppliers/', views.TopSuppliersView.as_view(), name='top-suppliers'),
    path('inventory-valuation/', views.InventoryValuationView.as_view(), name='inventory-valuation'),
    path('low-stock-alert/', views.LowStockAlertView.as_view(), name='low-stock-alert'),
    
    # Dashboard endpoints
    path('stats/', views.DashboardStatsView.as_view(), name='dashboard-stats'),
    path('inventory-value/', views.InventoryValueView.as_view(), name='inventory-value'),
    path('inventory-status/', views.InventoryStatusView.as_view(), name='inventory-status'),
    path('recent-activity/', views.RecentActivityView.as_view(), name='recent-activity'),
    path('low-stock-alerts/', views.LowStockAlertsView.as_view(), name='low-stock-alerts'),
]
