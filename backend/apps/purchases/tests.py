# purchases/tests.py
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from decimal import Decimal

from .models import Purchase, PurchaseItem, PurchasePayment
from apps.suppliers.models import Supplier
from apps.products.models import Product, Category, Brand, Unit, Stock

User = get_user_model()


class PurchaseModelTest(TestCase):
    """Test Purchase model"""
    
    def setUp(self):
        # Create supplier
        self.supplier = Supplier.objects.create(
            name="Test Supplier",
            email="supplier@test.com",
            phone="+1234567890"
        )
        
        # Create user
        self.user = User.objects.create_user(
            email="test@test.com",
            password="testpass123",
            role=User.Roles.STAFF,
            is_email_verified=True
        )
        
        # Create purchase
        self.purchase = Purchase.objects.create(
            supplier=self.supplier,
            user=self.user,
            subtotal=Decimal('1000.00'),
            tax_amount=Decimal('100.00'),
            discount=Decimal('50.00'),
            total_amount=Decimal('1050.00'),
            payment_mode=Purchase.PaymentMode.CASH,
            status=Purchase.Status.PAID
        )
    
    def test_purchase_creation(self):
        """Test purchase is created correctly"""
        self.assertEqual(self.purchase.supplier, self.supplier)
        self.assertEqual(self.purchase.status, Purchase.Status.PAID)
        self.assertTrue(self.purchase.invoice_no.startswith('PUR-'))
    
    def test_purchase_str(self):
        """Test string representation"""
        expected = f"{self.purchase.invoice_no} - {self.supplier.name}"
        self.assertEqual(str(self.purchase), expected)
    
    def test_invoice_auto_generation(self):
        """Test invoice number is auto-generated"""
        purchase2 = Purchase.objects.create(
            supplier=self.supplier,
            user=self.user,
            total_amount=Decimal('500.00')
        )
        
        self.assertTrue(purchase2.invoice_no.startswith('PUR-'))
        self.assertNotEqual(self.purchase.invoice_no, purchase2.invoice_no)


class PurchaseItemModelTest(TestCase):
    """Test PurchaseItem model"""
    
    def setUp(self):
        # Create required objects
        self.supplier = Supplier.objects.create(name="Test Supplier")
        self.user = User.objects.create_user(
            email="test@test.com",
            password="testpass123",
            role=User.Roles.STAFF,
            is_email_verified=True
        )
        
        self.category = Category.objects.create(name="Electronics")
        self.brand = Brand.objects.create(name="TestBrand")
        self.unit = Unit.objects.create(name="Piece", symbol="pc")
        
        self.product = Product.objects.create(
            name="Test Product",
            sku="TEST-001",
            category=self.category,
            brand=self.brand,
            unit=self.unit,
            cost_price=Decimal('100.00'),
            selling_price=Decimal('150.00')
        )
        
        self.purchase = Purchase.objects.create(
            supplier=self.supplier,
            user=self.user,
            total_amount=Decimal('500.00')
        )
    
    def test_purchase_item_creation(self):
        """Test purchase item creation"""
        item = PurchaseItem.objects.create(
            purchase=self.purchase,
            product=self.product,
            quantity=5,
            unit_cost=Decimal('100.00')
        )
        
        self.assertEqual(item.quantity, 5)
        self.assertEqual(item.unit_cost, Decimal('100.00'))
        self.assertEqual(item.total_cost, Decimal('500.00'))
    
    def test_total_cost_calculation(self):
        """Test total cost is calculated automatically"""
        item = PurchaseItem.objects.create(
            purchase=self.purchase,
            product=self.product,
            quantity=3,
            unit_cost=Decimal('200.00')
        )
        
        self.assertEqual(item.total_cost, Decimal('600.00'))


class PurchaseAPITest(TestCase):
    """Test Purchase API endpoints"""
    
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
            email="api@supplier.com"
        )
        
        # Create product
        self.category = Category.objects.create(name="Electronics")
        self.brand = Brand.objects.create(name="TestBrand")
        self.unit = Unit.objects.create(name="Piece", symbol="pc")
        
        self.product = Product.objects.create(
            name="API Test Product",
            sku="API-001",
            category=self.category,
            brand=self.brand,
            unit=self.unit,
            cost_price=Decimal('100.00'),
            selling_price=Decimal('150.00')
        )
        
        # Create stock
        Stock.objects.create(
            product=self.product,
            quantity=0,
            reorder_level=10
        )
    
    def test_list_purchases(self, request):
        """Test listing purchases"""
        response = self.client.get('/api/v1/purchases/purchases/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
    
    def test_create_purchase_staff(self):
        """Test creating purchase as staff"""
        self.client.force_authenticate(user=self.staff_user)
        
        data = {
            'supplier': self.supplier.id,
            'tax_amount': '50.00',
            'discount': '10.00',
            'payment_mode': 'CASH',
            'status': 'PAID',
            'items': [
                {
                    'product_id': self.product.id,
                    'quantity': 10,
                    'unit_cost': '100.00'
                }
            ]
        }
        
        response = self.client.post('/api/v1/purchases/purchases/', data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue('invoice_no' in response.data)
        
        # Verify stock was updated
        self.product.stock.refresh_from_db()
        self.assertEqual(self.product.stock.quantity, 10)
    
    def test_cancel_purchase(self):
        """Test cancelling a purchase"""
        self.client.force_authenticate(user=self.staff_user)
        
        # First create a purchase
        purchase = Purchase.objects.create(
            supplier=self.supplier,
            user=self.staff_user,
            total_amount=Decimal('1000.00'),
            status=Purchase.Status.PAID
        )
        
        PurchaseItem.objects.create(
            purchase=purchase,
            product=self.product,
            quantity=5,
            unit_cost=Decimal('100.00')
        )
        
        # Update stock
        self.product.stock.quantity = 5
        self.product.stock.save()
        
        # Cancel purchase
        response = self.client.post(f'/api/v1/purchases/purchases/{purchase.id}/cancel_purchase/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        purchase.refresh_from_db()
        self.assertEqual(purchase.status, Purchase.Status.CANCELLED)
        
        # Verify stock was restored
        self.product.stock.refresh_from_db()
        self.assertEqual(self.product.stock.quantity, 0)
    
    def test_purchase_summary(self):
        """Test purchase summary endpoint"""
        self.client.force_authenticate(user=self.staff_user)
        
        response = self.client.get('/api/v1/purchases/purchases/purchase_summary/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('total_purchases', response.data)
        self.assertIn('total_amount', response.data)
    
    def test_pending_payments(self):
        """Test pending payments endpoint"""
        self.client.force_authenticate(user=self.staff_user)
        
        # Create pending purchase
        Purchase.objects.create(
            supplier=self.supplier,
            user=self.staff_user,
            total_amount=Decimal('500.00'),
            status=Purchase.Status.PENDING
        )
        
        response = self.client.get('/api/v1/purchases/purchases/pending_payments/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreater(len(response.data), 0)
