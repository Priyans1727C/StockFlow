# suppliers/models.py
from django.db import models
from django.core.validators import EmailValidator, RegexValidator


class Supplier(models.Model):
    """
    Supplier/Vendor Master Data
    """
    
    name = models.CharField(max_length=200, unique=True, db_index=True)
    contact_person = models.CharField(max_length=100, blank=True)
    
    email = models.EmailField(
        validators=[EmailValidator()],
        blank=True,
        null=True
    )
    
    phone_regex = RegexValidator(
        regex=r'^\+?1?\d{9,15}$',
        message="Phone number must be entered in the format: '+999999999'. Up to 15 digits allowed."
    )
    phone = models.CharField(
        validators=[phone_regex],
        max_length=17,
        blank=True
    )
    
    website = models.URLField(
        max_length=200,
        blank=True,
        help_text="Company website URL"
    )
    
    address = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True, db_index=True)
    state = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100, blank=True)
    pincode = models.CharField(max_length=20, blank=True)
    
    # Tax Information
    gst_no = models.CharField(
        max_length=15,
        blank=True,
        verbose_name="GST Number"
    )
    pan_no = models.CharField(
        max_length=10,
        blank=True,
        verbose_name="PAN Number"
    )
    
    # Payment Terms
    credit_days = models.PositiveIntegerField(
        default=0,
        help_text="Number of days credit allowed"
    )
    
    # Status
    is_active = models.BooleanField(default=True, db_index=True)
    
    # Metadata
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['name']
        indexes = [
            models.Index(fields=['name', 'is_active']),
            models.Index(fields=['city']),
        ]
    
    def __str__(self):
        return self.name
    
    @property
    def total_purchases(self):
        """Total purchase amount from this supplier"""
        return self.purchases.aggregate(
            total=models.Sum('total_amount')
        )['total'] or 0
