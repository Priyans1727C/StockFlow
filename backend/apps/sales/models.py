# sales/models.py

from django.db import models
from django.conf import settings
from django.utils import timezone
from django.core.validators import MinValueValidator
from decimal import Decimal

from apps.products.models import Product


User = settings.AUTH_USER_MODEL


class Sale(models.Model):
    """
    Main Invoice / Bill Table
    """

    PAYMENT_CHOICES = [
        ('CASH', 'Cash'),
        ('UPI', 'UPI'),
        ('CARD', 'Card'),
    ]

    STATUS_CHOICES = [
        ('PAID', 'Paid'),
        ('PENDING', 'Pending'),
        ('CANCELLED', 'Cancelled'),
    ]

    invoice_no = models.CharField(
        max_length=50,
        unique=True,
        blank=True,
        db_index=True
    )
    
    so_number = models.CharField(
        max_length=50,
        blank=True,
        db_index=True,
        help_text="Sales Order Number"
    )
    
    customer_name = models.CharField(
        max_length=200,
        blank=True,
        db_index=True,
        help_text="Customer name for sales order"
    )

    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='sales'
    )

    subtotal = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )

    tax_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )

    discount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )

    total_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )

    payment_mode = models.CharField(
        max_length=10,
        choices=PAYMENT_CHOICES
    )

    status = models.CharField(
        max_length=15,
        choices=STATUS_CHOICES,
        default='PAID',
        db_index=True
    )
    
    sale_date = models.DateField(default=timezone.now, db_index=True)
    delivery_date = models.DateField(null=True, blank=True)
    payment_terms = models.CharField(max_length=50, blank=True, default="Net 30")
    shipping_address = models.TextField(blank=True)
    notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'created_at']),
            models.Index(fields=['status', 'created_at']),
        ]
        verbose_name_plural = "Sales"

    def __str__(self):
        return f"{self.invoice_no} - {self.total_amount}"

    def save(self, *args, **kwargs):
        """
        Auto-generate Invoice Number
        Example: INV-2026-00001
        """

        if not self.invoice_no:
            today = timezone.now().strftime('%Y')
            last_sale = Sale.objects.order_by('id').last()

            if last_sale:
                last_id = last_sale.id + 1
            else:
                last_id = 1

            self.invoice_no = f"INV-{today}-{str(last_id).zfill(5)}"

        super().save(*args, **kwargs)

    @property
    def net_total(self):
        """Net total after discount"""
        return self.total_amount

    def get_profit(self):
        """Calculate profit from this sale"""
        profit = 0
        for item in self.items.all():
            profit += (item.unit_price - item.product.cost_price) * item.quantity
        return profit


class SaleItem(models.Model):
    """
    Each Product in a Sale
    """

    sale = models.ForeignKey(
        Sale,
        on_delete=models.CASCADE,
        related_name='items'
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT,
        related_name='sale_items'
    )

    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])

    unit_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    total_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = "Sale Items"

    def __str__(self):
        return f"{self.product.name} ({self.quantity})"

    def save(self, *args, **kwargs):
        """
        Auto-calculate total price
        """

        self.total_price = Decimal(self.quantity) * self.unit_price
        super().save(*args, **kwargs)

    @property
    def profit(self):
        """Calculate profit on this line item"""
        return (self.unit_price - self.product.cost_price) * self.quantity


class Payment(models.Model):
    """
    Payment Information (Basic Version)
    """

    PAYMENT_STATUS = [
        ('SUCCESS', 'Success'),
        ('FAILED', 'Failed'),
        ('PENDING', 'Pending'),
    ]

    sale = models.OneToOneField(
        Sale,
        on_delete=models.CASCADE,
        related_name='payment'
    )

    method = models.CharField(
        max_length=10,
        choices=Sale.PAYMENT_CHOICES
    )

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    transaction_id = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        db_index=True
    )

    status = models.CharField(
        max_length=10,
        choices=PAYMENT_STATUS,
        default='SUCCESS',
        db_index=True
    )

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = "Payments"

    def __str__(self):
        return f"{self.method} - {self.amount} ({self.status})"
