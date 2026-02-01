from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase, APIClient
from rest_framework import status
from decimal import Decimal
from .models import Sale, SaleItem, Payment
from apps.products.models import Category, Product, Unit

User = get_user_model()


class SaleModelTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="staff@test.com",
            password="testpass123",
            role="STAFF",
            is_email_verified=True
        )
        self.category = Category.objects.create(name="Electronics")
        self.unit = Unit.objects.create(name="Piece", symbol="pcs")
        self.product = Product.objects.create(
            name="Laptop",
            sku="LAP-001",
            category=self.category,
            unit=self.unit,
            cost_price="500.00",
            selling_price="800.00",
            tax_percent=10
        )

    def test_sale_creation(self):
        sale = Sale.objects.create(
            user=self.user,
            subtotal="800.00",
            tax_amount="80.00",
            discount="0.00",
            total_amount="880.00",
            payment_mode="CASH",
            status="PAID"
        )
        self.assertEqual(sale.user, self.user)
        self.assertTrue(sale.invoice_no.startswith("INV-"))

    def test_invoice_auto_generation(self):
        sale1 = Sale.objects.create(
            user=self.user,
            subtotal="800.00",
            tax_amount="80.00",
            discount="0.00",
            total_amount="880.00",
            payment_mode="CASH"
        )
        sale2 = Sale.objects.create(
            user=self.user,
            subtotal="800.00",
            tax_amount="80.00",
            discount="0.00",
            total_amount="880.00",
            payment_mode="CASH"
        )
        self.assertNotEqual(sale1.invoice_no, sale2.invoice_no)


class SaleItemModelTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="staff@test.com",
            password="testpass123",
            role="STAFF",
            is_email_verified=True
        )
        self.category = Category.objects.create(name="Electronics")
        self.unit = Unit.objects.create(name="Piece", symbol="pcs")
        self.product = Product.objects.create(
            name="Laptop",
            sku="LAP-001",
            category=self.category,
            unit=self.unit,
            cost_price="500.00",
            selling_price="800.00"
        )
        self.sale = Sale.objects.create(
            user=self.user,
            subtotal="800.00",
            tax_amount="0.00",
            discount="0.00",
            total_amount="800.00",
            payment_mode="CASH"
        )

    def test_sale_item_creation(self):
        item = SaleItem.objects.create(
            sale=self.sale,
            product=self.product,
            quantity=2,
            unit_price="800.00"
        )
        self.assertEqual(item.total_price, Decimal("1600.00"))

    def test_profit_calculation(self):
        item = SaleItem.objects.create(
            sale=self.sale,
            product=self.product,
            quantity=2,
            unit_price="800.00"
        )
        expected_profit = (Decimal("800.00") - Decimal("500.00")) * 2
        self.assertEqual(item.profit, expected_profit)


class SaleAPITest(APITestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin_user = User.objects.create_user(
            email="admin@test.com",
            password="testpass123",
            role="ADMIN",
            is_email_verified=True
        )
        self.staff_user = User.objects.create_user(
            email="staff@test.com",
            password="testpass123",
            role="STAFF",
            is_email_verified=True
        )
        self.customer_user = User.objects.create_user(
            email="customer@test.com",
            password="testpass123",
            role="CUSTOMER",
            is_email_verified=True
        )
        self.category = Category.objects.create(name="Electronics")
        self.unit = Unit.objects.create(name="Piece", symbol="pcs")
        self.product = Product.objects.create(
            name="Laptop",
            sku="LAP-001",
            category=self.category,
            unit=self.unit,
            cost_price="500.00",
            selling_price="800.00",
            tax_percent=10
        )

    def test_create_sale_authenticated(self):
        """Test creating a sale requires authentication"""
        data = {
            "items": [
                {
                    "product_id": self.product.id,
                    "quantity": 2,
                    "unit_price": "800.00"
                }
            ],
            "payment_mode": "CASH",
            "discount": "0.00"
        }
        response = self.client.post('/api/v1/sales/sales/', data, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_create_sale_as_staff(self):
        """Test creating a sale as staff member"""
        self.client.force_authenticate(user=self.staff_user)
        # Add stock to product first
        self.product.stock.quantity = 10
        self.product.stock.save()

        data = {
            "items": [
                {
                    "product_id": self.product.id,
                    "quantity": 2,
                    "unit_price": "800.00"
                }
            ],
            "payment_mode": "CASH",
            "discount": "0.00"
        }
        response = self.client.post('/api/v1/sales/sales/', data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue('invoice_no' in response.data)

    def test_create_sale_reduces_stock(self):
        """Test that creating a sale reduces product stock"""
        self.client.force_authenticate(user=self.staff_user)
        self.product.stock.quantity = 10
        self.product.stock.save()
        initial_stock = self.product.stock.quantity

        data = {
            "items": [
                {
                    "product_id": self.product.id,
                    "quantity": 3,
                    "unit_price": "800.00"
                }
            ],
            "payment_mode": "CASH",
            "discount": "0.00"
        }
        response = self.client.post('/api/v1/sales/sales/', data, format='json')
        
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock.quantity, initial_stock - 3)

    def test_cancel_sale(self):
        """Test cancelling a sale restores stock"""
        self.client.force_authenticate(user=self.staff_user)
        self.product.stock.quantity = 10
        self.product.stock.save()

        # Create sale
        data = {
            "items": [
                {
                    "product_id": self.product.id,
                    "quantity": 3,
                    "unit_price": "800.00"
                }
            ],
            "payment_mode": "CASH"
        }
        response = self.client.post('/api/v1/sales/sales/', data, format='json')
        sale_id = response.data['id']

        # Cancel sale
        response = self.client.post(f'/api/v1/sales/sales/{sale_id}/cancel_sale/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # Check stock restored
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock.quantity, 10)

    def test_sales_summary(self):
        """Test getting sales summary"""
        self.client.force_authenticate(user=self.staff_user)
        
        # Create a sale
        sale = Sale.objects.create(
            user=self.staff_user,
            subtotal="1600.00",
            tax_amount="160.00",
            discount="0.00",
            total_amount="1760.00",
            payment_mode="CASH"
        )

        response = self.client.get('/api/v1/sales/sales/sales_summary/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('total_sales', response.data)


class PaymentModelTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="staff@test.com",
            password="testpass123",
            role="STAFF",
            is_email_verified=True
        )
        self.sale = Sale.objects.create(
            user=self.user,
            subtotal="800.00",
            tax_amount="0.00",
            discount="0.00",
            total_amount="800.00",
            payment_mode="CASH"
        )

    def test_payment_creation(self):
        payment = Payment.objects.create(
            sale=self.sale,
            method="CASH",
            amount="800.00",
            status="SUCCESS"
        )
        self.assertEqual(payment.sale, self.sale)
        self.assertEqual(payment.status, "SUCCESS")

