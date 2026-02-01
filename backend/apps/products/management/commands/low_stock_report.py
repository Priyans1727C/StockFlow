from django.core.management.base import BaseCommand
from apps.products.models import Product
from apps.products.services import ProductService


class Command(BaseCommand):
    help = 'Display products with low stock'

    def add_arguments(self, parser):
        parser.add_argument(
            '--csv',
            action='store_true',
            help='Output as CSV format',
        )

    def handle(self, *args, **options):
        products = ProductService.get_low_stock_products()

        if not products:
            self.stdout.write(self.style.SUCCESS('No products with low stock'))
            return

        if options['csv']:
            self.stdout.write('SKU,Name,Current Stock,Minimum Level,Below By')
            for product in products:
                below_by = product.stock.minimum_level - product.stock.quantity
                self.stdout.write(f'{product.sku},{product.name},{product.stock.quantity},{product.stock.minimum_level},{below_by}')
        else:
            self.stdout.write(self.style.WARNING('Products with Low Stock:'))
            self.stdout.write('=' * 80)
            for product in products:
                below_by = product.stock.minimum_level - product.stock.quantity
                self.stdout.write(
                    f'  {product.sku:20} | {product.name:30} | '
                    f'Stock: {product.stock.quantity:5} | '
                    f'Min: {product.stock.minimum_level:5} | '
                    f'Below by: {below_by:3}'
                )
