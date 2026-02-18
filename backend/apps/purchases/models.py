# purchases/models.py

from django.db import models
from django.conf import settings
from django.utils import timezone
from django.core.validators import MinValueValidator
from decimal import Decimal

from apps.products.models import Product
from apps.suppliers.models import Supplier


User = settings.AUTH_USER_MODEL


class Purchase(models.Model):
    """
    Main Purchase Bill / Invoice
    Handles stock inflow from suppliers
    """

    class PaymentMode(models.TextChoices):
        CASH = 'CASH', 'Cash'
        UPI = 'UPI', 'UPI'
        BANK = 'BANK', 'Bank Transfer'
        CARD = 'CARD', 'Card'
        CHEQUE = 'CHEQUE', 'Cheque'

    class Status(models.TextChoices):
        PAID = 'PAID', 'Paid'
        PENDING = 'PENDING', 'Pending'
        CANCELLED = 'CANCELLED', 'Cancelled'
        PARTIAL = 'PARTIAL', 'Partial Payment'

    invoice_no = models.CharField(
        max_length=50,
        unique=True,
        blank=True,
        db_index=True
    )
    
    po_number = models.CharField(
        max_length=50,
        blank=True,
        db_index=True,
        help_text="Purchase Order Number"
    )

    supplier = models.ForeignKey(
        Supplier,
        on_delete=models.PROTECT,
        related_name='purchases',
        db_index=True
    )

    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='purchases',
        help_text="User who created this purchase"
    )

    subtotal = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(Decimal('0.00'))]
    )

    tax_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(Decimal('0.00'))]
    )

    discount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(Decimal('0.00'))]
    )

    total_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(Decimal('0.00'))]
    )

    payment_mode = models.CharField(
        max_length=10,
        choices=PaymentMode.choices,
        default=PaymentMode.CASH
    )

    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.PAID,
        db_index=True
    )

    purchase_date = models.DateField(default=timezone.now, db_index=True)
    expected_delivery_date = models.DateField(null=True, blank=True)
    received_date = models.DateField(null=True, blank=True)
    payment_terms = models.CharField(max_length=50, blank=True, default="Net 30")
    notes = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['invoice_no']),
            models.Index(fields=['status', 'purchase_date']),
            models.Index(fields=['supplier', 'created_at']),
        ]

    def __str__(self):
        return f"{self.invoice_no} - {self.supplier.name}"

    def save(self, *args, **kwargs):
        """
        Auto-generate Purchase Invoice Number
        Example: PUR-2026-00001
        """
        if not self.invoice_no:
            from django.db import transaction
            with transaction.atomic():
                year = timezone.now().strftime('%Y')
                month = timezone.now().strftime('%m')
                
                # Get count of purchases this month
                count = Purchase.objects.filter(
                    invoice_no__startswith=f"PUR-{year}-{month}"
                ).count() + 1
                
                self.invoice_no = f"PUR-{year}-{month}-{str(count).zfill(5)}"
        
        super().save(*args, **kwargs)
    
    @property
    def total_items(self):
        """Total number of items in purchase"""
        return self.items.count()
    
    @property
    def total_quantity(self):
        """Total quantity of all items"""
        return sum(item.quantity for item in self.items.all())
    
    def calculate_totals(self):
        """Calculate and update purchase totals"""
        self.subtotal = sum(item.total_cost for item in self.items.all())
        self.total_amount = self.subtotal + self.tax_amount - self.discount
        return self.total_amount


class PurchaseItem(models.Model):
    """
    Each Product in Purchase
    Represents individual line items in a purchase order
    """

    purchase = models.ForeignKey(
        Purchase,
        on_delete=models.CASCADE,
        related_name='items'
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name='purchase_items'
    )

    quantity = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )

    unit_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))],
        help_text="Cost per unit from supplier"
    )

    total_cost = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))]
    )
    
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f"{self.product.name} ({self.quantity} units)"

    def save(self, *args, **kwargs):
        """Auto-calculate total cost"""
        self.total_cost = Decimal(str(self.quantity)) * self.unit_cost
        super().save(*args, **kwargs)


class PurchasePayment(models.Model):
    """
    Payment for Purchase
    Tracks payment details for purchase transactions
    """

    class PaymentStatus(models.TextChoices):
        SUCCESS = 'SUCCESS', 'Success'
        FAILED = 'FAILED', 'Failed'
        PENDING = 'PENDING', 'Pending'

    purchase = models.OneToOneField(
        Purchase,
        on_delete=models.CASCADE,
        related_name='payment'
    )

    method = models.CharField(
        max_length=10,
        choices=Purchase.PaymentMode.choices
    )

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.01'))]
    )

    reference_no = models.CharField(
        max_length=100,
        blank=True,
        help_text="Transaction/Cheque/Reference number"
    )

    status = models.CharField(
        max_length=10,
        choices=PaymentStatus.choices,
        default=PaymentStatus.SUCCESS,
        db_index=True
    )
    
    payment_date = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.method} - ₹{self.amount} ({self.status})"
