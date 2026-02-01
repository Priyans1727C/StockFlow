# Product Module Documentation

## Overview

The Product module manages the inventory's core entities: products, categories, brands, units, and stock tracking. It provides a complete REST API for product CRUD operations with role-based access control and stock management.

## Architecture

### Models

#### Product
Main product model with pricing and metadata.
- **Fields**: name, sku, barcode, description, category, brand, unit, cost_price, selling_price, tax_percent
- **Properties**: `profit_margin`, `selling_price_with_tax`
- **Related**: Category (ForeignKey), Brand (ForeignKey), Unit (ForeignKey), Stock (OneToOneField)

#### Stock
Real-time stock tracking per product.
- **Fields**: product, quantity, minimum_level, reorder_level, last_restock_date
- **Properties**: `is_low_stock`, `needs_reorder`
- **Auto-created**: When Product is created

#### StockHistory
Complete audit trail of all stock movements.
- **Types**: IN, OUT, TRANSFER, ADJUSTMENT
- **Tracks**: quantity_before, quantity_after, change_type, reference, notes

#### Category, Brand, Unit
Supporting entities for product classification.

## API Endpoints

### Products
```
GET    /api/v1/products/products/              # List all active products
POST   /api/v1/products/products/              # Create product (Staff/Admin)
GET    /api/v1/products/products/{id}/         # Get product details
PATCH  /api/v1/products/products/{id}/         # Update product (Staff/Admin)
DELETE /api/v1/products/products/{id}/         # Delete product (Staff/Admin)
POST   /api/v1/products/products/{id}/adjust_stock/  # Adjust stock
GET    /api/v1/products/products/{id}/stock_history/ # Get stock history
GET    /api/v1/products/products/low_stock/    # Get low stock products
```

### Categories
```
GET    /api/v1/products/categories/            # List categories
POST   /api/v1/products/categories/            # Create category (Staff/Admin)
GET    /api/v1/products/categories/{id}/       # Get category details
PATCH  /api/v1/products/categories/{id}/       # Update category (Staff/Admin)
DELETE /api/v1/products/categories/{id}/       # Delete category (Staff/Admin)
```

### Brands
```
GET    /api/v1/products/brands/                # List brands
POST   /api/v1/products/brands/                # Create brand (Staff/Admin)
GET    /api/v1/products/brands/{id}/           # Get brand details
PATCH  /api/v1/products/brands/{id}/           # Update brand (Staff/Admin)
DELETE /api/v1/products/brands/{id}/           # Delete brand (Staff/Admin)
```

### Units
```
GET    /api/v1/products/units/                 # List units
POST   /api/v1/products/units/                 # Create unit (Staff/Admin)
GET    /api/v1/products/units/{id}/            # Get unit details
PATCH  /api/v1/products/units/{id}/            # Update unit (Staff/Admin)
DELETE /api/v1/products/units/{id}/            # Delete unit (Staff/Admin)
```

### Stock & History (Read-Only)
```
GET    /api/v1/products/stock/                 # List all stock records
GET    /api/v1/products/stock/{id}/            # Get stock details
GET    /api/v1/products/stock-history/         # List all stock movements
GET    /api/v1/products/stock-history/{id}/    # Get history record
```

## Usage Examples

### Create Product
```bash
curl -X POST http://localhost:8000/api/v1/products/products/ \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Samsung 55\" TV",
    "sku": "SAM-TV-55-001",
    "barcode": "1234567890123",
    "description": "55 inch Full HD Smart TV",
    "category_id": 1,
    "brand_id": 1,
    "unit_id": 1,
    "cost_price": "400.00",
    "selling_price": "599.99",
    "tax_percent": 10
  }'
```

### Adjust Stock (Add Inventory)
```bash
curl -X POST http://localhost:8000/api/v1/products/products/1/adjust_stock/ \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "change_type": "IN",
    "quantity": 50,
    "notes": "Purchase Order #PO-2024-001"
  }'
```

### Remove Stock (Sale)
```bash
curl -X POST http://localhost:8000/api/v1/products/products/1/adjust_stock/ \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "change_type": "OUT",
    "quantity": 5,
    "notes": "Sale Invoice #INV-2024-001"
  }'
```

### Get Low Stock Products
```bash
curl http://localhost:8000/api/v1/products/products/low_stock/ \
  -H "Authorization: Bearer <token>"
```

### Get Stock History
```bash
curl http://localhost:8000/api/v1/products/products/1/stock_history/ \
  -H "Authorization: Bearer <token>"
```

## Permissions & Throttling

### Permission Classes
- **IsStaffOrReadOnly**: Staff/Admin can create/edit, everyone can read
- **IsStaff**: Only Staff/Admin access

### Throttle Scopes
- `products`: 100/hour (main product endpoints)
- `product_category`: 50/hour
- `product_brand`: 50/hour
- `product_unit`: 50/hour
- `stock_management`: 30/hour (adjust_stock)
- `stock_history`: 50/hour

## Services

### ProductService
- `adjust_stock()` - Update stock with history tracking
- `get_low_stock_products()` - Products below minimum level
- `get_reorder_needed_products()` - Products below reorder level
- `calculate_inventory_value()` - Total inventory cost
- `check_stock_availability()` - Verify sufficient stock

### CategoryService
- `get_category_products_count()` - Active products in category
- `get_category_inventory_value()` - Category inventory total cost

### StockService
- `transfer_stock()` - Inter-product stock transfers (for multi-branch)

## Management Commands

### Low Stock Report
```bash
# Display in terminal
python manage.py low_stock_report

# Export as CSV
python manage.py low_stock_report --csv > low_stock.csv
```

## Database Optimization

### Indexes
- SKU (unique)
- Barcode (searchable)
- Category + is_active (filtered queries)
- Product (stock lookups)
- Created dates (sorting/filtering)

### Query Optimization
- `select_related()` for ForeignKey (category, brand, unit)
- `prefetch_related()` for reverse relations
- `.only()` for specific fields when possible

## Validation Rules

1. **SKU Uniqueness**: Each product must have unique SKU
2. **Price Validation**: selling_price ≥ cost_price (required)
3. **Tax Range**: 0-100% allowed
4. **Stock Quantities**: All must be ≥ 0
5. **Quantity Movements**: Must be > 0 and <= available stock (for OUT)

## Testing

Run all tests:
```bash
python manage.py test apps.products
```

Run specific test:
```bash
python manage.py test apps.products.tests.ProductAPITest.test_create_product_as_staff
```

Coverage:
```bash
coverage run --source='apps.products' manage.py test apps.products
coverage report
```

## Future Enhancements

These are NOT implemented yet (as per requirements):
- Sales tracking (sales module)
- Purchase management (purchases module)
- Supplier relationships (suppliers module)
- Multi-branch inventory (branches module)
- Advanced reporting (reports module)
- Demand forecasting (forecasting module)
- Low-stock notifications (notifications module)

## Common Issues

### Issue: Stock not updating
**Solution**: Ensure you're authenticated as Staff/Admin and using the `/adjust_stock/` endpoint

### Issue: Getting 404 on products endpoint
**Solution**: Verify products app is in INSTALLED_APPS and URLs are included in core/urls.py

### Issue: Sold out detection
**Solution**: Use `stock.quantity == 0` or add endpoint filter `?in_stock=true` in future

## Development Notes

- Auto-creates Stock entry when Product is created (via model's create method)
- All stock adjustments are atomic transactions (all-or-nothing)
- StockHistory is immutable (no updates, only inserts)
- Image support planned for future (Product.image field)
