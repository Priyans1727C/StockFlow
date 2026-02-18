import json
import os
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from decimal import Decimal
from datetime import datetime

from apps.products.models import Category, Brand, Unit, Product, Stock
from apps.suppliers.models import Supplier
from apps.purchases.models import Purchase, PurchaseItem
from apps.sales.models import Sale, SaleItem
from apps.users.models import UserProfile

User = get_user_model()


class Command(BaseCommand):
    help = 'Populate database with sample data from JSON file'

    def add_arguments(self, parser):
        parser.add_argument(
            'json_file',
            type=str,
            default='sample_data.json',
            nargs='?',
            help='Path to JSON file with sample data'
        )

    @transaction.atomic
    def handle(self, *args, **options):
        json_file = options['json_file']
        
        if not os.path.exists(json_file):
            self.stdout.write(
                self.style.ERROR(f'JSON file not found: {json_file}')
            )
            return

        try:
            with open(json_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
        except json.JSONDecodeError as e:
            self.stdout.write(
                self.style.ERROR(f'Invalid JSON file: {str(e)}')
            )
            return

        # Load data in order
        self.stdout.write(self.style.SUCCESS('Loading Users...'))
        users_map = self._load_users(data.get('users', []))

        self.stdout.write(self.style.SUCCESS('Loading Suppliers...'))
        suppliers_map = self._load_suppliers(data.get('suppliers', []))

        self.stdout.write(self.style.SUCCESS('Loading Categories...'))
        categories_map = self._load_categories(data.get('categories', []))

        self.stdout.write(self.style.SUCCESS('Loading Brands...'))
        brands_map = self._load_brands(data.get('brands', []))

        self.stdout.write(self.style.SUCCESS('Loading Units...'))
        units_map = self._load_units(data.get('units', []))

        self.stdout.write(self.style.SUCCESS('Loading Products...'))
        products_map = self._load_products(
            data.get('products', []),
            categories_map,
            brands_map,
            suppliers_map,
            units_map
        )

        self.stdout.write(self.style.SUCCESS('Loading Purchases...'))
        self._load_purchases(data.get('purchases', []), suppliers_map, products_map)

        self.stdout.write(self.style.SUCCESS('Loading Sales...'))
        self._load_sales(data.get('sales', []), products_map)

        self.stdout.write(self.style.SUCCESS(self.style.SUCCESS('✓ All data loaded successfully!')))

    def _load_users(self, users_data):
        users_map = {}
        for user_data in users_data:
            email = user_data.get('email')
            if User.objects.filter(email=email).exists():
                user = User.objects.get(email=email)
                self.stdout.write(f'  → User: {email} already exists')
            else:
                full_name = f"{user_data.get('first_name', '')} {user_data.get('last_name', '')}".strip()
                user = User.objects.create_user(
                    email=email,
                    password=user_data.get('password'),
                    full_name=full_name,
                    role=user_data.get('role', 'CUSTOMER'),
                    is_email_verified=user_data.get('is_email_verified', True),
                    is_active=user_data.get('is_active', True),
                )
                if user_data.get('role') == 'ADMIN':
                    user.is_staff = True
                    user.is_superuser = True
                    user.save()
                
                # Create profile
                profile_data = user_data.get('profile', {})
                profile, _ = UserProfile.objects.get_or_create(user=user)
                profile.phone_number = profile_data.get('phone', '')
                profile.address = profile_data.get('address', '')
                profile.save()
                self.stdout.write(f'  ✓ Created user: {email}')
            
            users_map[email] = user
        return users_map

    def _load_suppliers(self, suppliers_data):
        suppliers_map = {}
        for supplier_data in suppliers_data:
            name = supplier_data.get('name')
            supplier, created = Supplier.objects.get_or_create(
                name=name,
                defaults={
                    'contact_person': supplier_data.get('contact_person', ''),
                    'email': supplier_data.get('email', ''),
                    'phone': supplier_data.get('phone', ''),
                    'website': supplier_data.get('website', ''),
                    'address': supplier_data.get('address', ''),
                    'city': supplier_data.get('city', ''),
                    'state': supplier_data.get('state', ''),
                    'country': supplier_data.get('country', ''),
                    'pincode': supplier_data.get('pincode', ''),
                    'gst_no': supplier_data.get('gst_no', ''),
                    'pan_no': supplier_data.get('pan_no', ''),
                    'credit_days': supplier_data.get('credit_days', 0),
                    'is_active': supplier_data.get('is_active', True),
                    'notes': supplier_data.get('notes', ''),
                }
            )
            status = '✓ Created' if created else '→'
            self.stdout.write(f'  {status} supplier: {name}')
            suppliers_map[name] = supplier
        return suppliers_map

    def _load_categories(self, categories_data):
        categories_map = {}
        for category_data in categories_data:
            name = category_data.get('name')
            category, created = Category.objects.get_or_create(
                name=name,
                defaults={
                    'description': category_data.get('description', ''),
                }
            )
            status = '✓ Created' if created else '→'
            self.stdout.write(f'  {status} category: {name}')
            categories_map[name] = category
        return categories_map

    def _load_brands(self, brands_data):
        brands_map = {}
        for brand_data in brands_data:
            name = brand_data.get('name')
            brand, created = Brand.objects.get_or_create(
                name=name,
                defaults={
                    'is_active': True,
                }
            )
            status = '✓ Created' if created else '→'
            self.stdout.write(f'  {status} brand: {name}')
            brands_map[name] = brand
        return brands_map

    def _load_units(self, units_data):
        units_map = {}
        for unit_data in units_data:
            name = unit_data.get('name')
            unit, created = Unit.objects.get_or_create(
                name=name,
                defaults={
                    'symbol': unit_data.get('short_code', ''),
                }
            )
            status = '✓ Created' if created else '→'
            self.stdout.write(f'  {status} unit: {name}')
            units_map[name] = unit
        return units_map

    def _load_products(self, products_data, categories_map, brands_map, suppliers_map, units_map):
        products_map = {}
        for product_data in products_data:
            sku = product_data.get('sku')
            product, created = Product.objects.get_or_create(
                sku=sku,
                defaults={
                    'name': product_data.get('name'),
                    'barcode': product_data.get('barcode', ''),
                    'description': product_data.get('description', ''),
                    'category': categories_map.get(product_data.get('category')),
                    'brand': brands_map.get(product_data.get('brand')),
                    'unit': units_map.get(product_data.get('unit')),
                    'cost_price': Decimal(str(product_data.get('cost_price', 0))),
                    'selling_price': Decimal(str(product_data.get('selling_price', 0))),
                    'tax_percent': float(product_data.get('tax_rate', 0)),
                    'is_active': product_data.get('is_active', True),
                }
            )
            
            if created:
                # Create stock
                stock_qty = product_data.get('stock', 0)
                # Handle both int and dict formats
                if isinstance(stock_qty, dict):
                    Stock.objects.create(
                        product=product,
                        quantity=stock_qty.get('quantity', 0),
                        minimum_level=stock_qty.get('minimum_level', 5),
                        reorder_level=stock_qty.get('reorder_level', 10),
                    )
                else:
                    Stock.objects.create(
                        product=product,
                        quantity=stock_qty,
                        minimum_level=5,
                        reorder_level=10,
                    )
                self.stdout.write(f'  ✓ Created product: {product_data.get("name")}')
            else:
                self.stdout.write(f'  → Product: {product_data.get("name")} already exists')
            
            products_map[product_data.get('name')] = product
        return products_map

    def _load_purchases(self, purchases_data, suppliers_map, products_map):
        for purchase_data in purchases_data:
            ref_no = purchase_data.get('reference_no')
            if Purchase.objects.filter(po_number=ref_no).exists():
                self.stdout.write(f'  → Purchase {ref_no} already exists')
                continue

            supplier = suppliers_map.get(purchase_data.get('supplier'))
            if not supplier:
                self.stdout.write(f'  ✗ Supplier not found for purchase {ref_no}')
                continue

            total_amount = Decimal(str(purchase_data.get('total_amount', 0)))

            purchase = Purchase.objects.create(
                po_number=ref_no,
                supplier=supplier,
                status=purchase_data.get('status', 'PAID'),
                total_amount=total_amount,
                notes=purchase_data.get('notes', ''),
            )

            # Set the created_at timestamp from purchase_date
            purchase_date_str = purchase_data.get('purchase_date')
            if purchase_date_str:
                purchase_datetime = datetime.strptime(purchase_date_str, '%Y-%m-%d')
                purchase.created_at = timezone.make_aware(purchase_datetime)
                purchase.save(update_fields=['created_at'])

            # Add purchase items
            for item_data in purchase_data.get('items', []):
                product_name = item_data.get('product')
                product = products_map.get(product_name)
                if product:
                    PurchaseItem.objects.create(
                        purchase=purchase,
                        product=product,
                        quantity=int(item_data.get('quantity', 1)),
                        unit_cost=Decimal(str(item_data.get('unit_cost', 0))),
                    )

            self.stdout.write(f'  ✓ Created purchase: {purchase.po_number}')

    def _load_sales(self, sales_data, products_map):
        for sale_data in sales_data:
            ref_no = sale_data.get('reference_no')
            if Sale.objects.filter(so_number=ref_no).exists():
                self.stdout.write(f'  → Sale {ref_no} already exists')
                continue

            total_amount = Decimal(str(sale_data.get('total_amount', 0)))

            sale = Sale.objects.create(
                so_number=ref_no,
                customer_name=sale_data.get('customer_name', ''),
                status=sale_data.get('status', 'PAID'),
                total_amount=total_amount,
                notes=sale_data.get('notes', ''),
            )

            # Set the created_at timestamp from sale_date
            sale_date_str = sale_data.get('sale_date')
            if sale_date_str:
                sale_datetime = datetime.strptime(sale_date_str, '%Y-%m-%d')
                sale.created_at = timezone.make_aware(sale_datetime)
                sale.save(update_fields=['created_at'])

            # Add sale items
            for item_data in sale_data.get('items', []):
                product_name = item_data.get('product')
                product = products_map.get(product_name)
                if product:
                    SaleItem.objects.create(
                        sale=sale,
                        product=product,
                        quantity=int(item_data.get('quantity', 1)),
                        unit_price=Decimal(str(item_data.get('selling_price', 0))),
                    )

            self.stdout.write(f'  ✓ Created sale: {sale.so_number}')
