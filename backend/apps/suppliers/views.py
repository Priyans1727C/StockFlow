# suppliers/views.py
from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from apps.users.permissions import IsStaffOrReadOnly
from .models import Supplier
from .serializers import SupplierSerializer, SupplierListSerializer


class SupplierViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Supplier CRUD operations
    
    list: Get all suppliers
    retrieve: Get supplier details
    create: Create new supplier (Staff only)
    update: Update supplier (Staff only)
    partial_update: Partial update supplier (Staff only)
    destroy: Delete supplier (Staff only)
    """
    
    queryset = Supplier.objects.all()
    permission_classes = [IsStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['is_active', 'city', 'state', 'country']
    search_fields = ['name', 'contact_person', 'email', 'phone', 'gst_no']
    ordering_fields = ['name', 'created_at', 'city']
    ordering = ['name']
    throttle_scope = 'suppliers'
    
    def get_serializer_class(self):
        """Use lightweight serializer for list"""
        if self.action == 'list':
            return SupplierListSerializer
        return SupplierSerializer
    
    @action(detail=False, methods=['get'])
    def active(self, request):
        """Get only active suppliers"""
        queryset = self.queryset.filter(is_active=True)
        serializer = SupplierListSerializer(queryset, many=True)
        return Response(serializer.data)
