# suppliers/tests.py
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from .models import Supplier

User = get_user_model()


class SupplierModelTest(TestCase):
    """Test Supplier model"""
    
    def setUp(self):
        self.supplier = Supplier.objects.create(
            name="Test Supplier",
            contact_person="John Doe",
            email="john@supplier.com",
            phone="+1234567890",
            city="New York",
            credit_days=30
        )
    
    def test_supplier_creation(self):
        """Test supplier is created correctly"""
        self.assertEqual(self.supplier.name, "Test Supplier")
        self.assertEqual(self.supplier.contact_person, "John Doe")
        self.assertTrue(self.supplier.is_active)
    
    def test_supplier_str(self):
        """Test string representation"""
        self.assertEqual(str(self.supplier), "Test Supplier")


class SupplierAPITest(TestCase):
    """Test Supplier API endpoints"""
    
    def setUp(self):
        self.client = APIClient()
        
        # Create staff user
        self.staff_user = User.objects.create_user(
            email="staff@test.com",
            password="testpass123",
            role=User.Roles.STAFF,
            is_email_verified=True
        )
        
        # Create supplier
        self.supplier = Supplier.objects.create(
            name="API Test Supplier",
            email="api@supplier.com",
            phone="+1234567890"
        )
    
    def test_list_suppliers(self):
        """Test listing suppliers (no auth required for read)"""
        response = self.client.get('/api/v1/suppliers/suppliers/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
    
    def test_create_supplier_staff(self):
        """Test creating supplier as staff"""
        self.client.force_authenticate(user=self.staff_user)
        
        data = {
            'name': 'New Supplier',
            'contact_person': 'Jane Doe',
            'email': 'jane@supplier.com',
            'phone': '+9876543210',
            'city': 'Chicago',
            'credit_days': 45
        }
        
        response = self.client.post('/api/v1/suppliers/suppliers/', data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'New Supplier')
