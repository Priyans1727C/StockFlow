# Sales Module Documentation

## Overview

The Sales module manages invoice generation, sales transactions, payment tracking, and profit calculations. It integrates with the Product module for automatic stock reduction on sales.

## Architecture

### Models

#### Sale
Main sales/invoice model with payment and tax tracking.
- **Fields**: invoice_no, user, subtotal, tax_amount, discount, total_amount, payment_mode, status
- **Properties**: `net_total`, `get_profit()`
- **Auto-features**: Invoice number generation (INV-YYYY-NNNNN)

#### SaleItem
Line items in a sale transaction.
- **Fields**: sale, product, quantity, unit_price, total_price
- **Properties**: `profit`
- **Auto-calculation**: total_price = quantity × unit_price

#### Payment
Payment information for each sale.
- **Fields**: sale, method, amount, transaction_id, status
- **Statuses**: SUCCESS, FAILED, PENDING

## API Endpoints

### Sales
```
GET    /api/v1/sales/sales/                    # List sales
POST   /api/v1/sales/sales/                    # Create sale (Staff/Admin)
GET    /api/v1/sales/sales/{id}/               # Get sale details
POST   /api/v1/sales/sales/{id}/cancel_sale/   # Cancel sale & restore stock
GET    /api/v1/sales/sales/sales_summary/      # Get sales statistics
GET    /api/v1/sales/sales/{id}/profit_details/ # Get profit breakdown
```

### Sale Items (Read-Only)
```
GET    /api/v1/sales/sale-items/               # List all sale items
GET    /api/v1/sales/sale-items/{id}/          # Get item details
```

### Payments (Read-Only)
```
GET    /api/v1/sales/payments/                 # List all payments
GET    /api/v1/sales/payments/{id}/            # Get payment details
GET    /api/v1/sales/payments/payment_summary/ # Payment breakdown by method
```

## Usage Examples

### Create a Sale
```bash
curl -X POST http://localhost:8000/api/v1/sales/sales/ \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "items": [
      {
        "product_id": 1,
        "quantity": 2,
        "unit_price": "800.00"
      },
      {
        "product_id": 2,
        "quantity": 1,
        "unit_price": "500.00"
      }
    ],
    "discount": "100.00",
    "payment_mode": "CARD",
    "transaction_id": "TXN-20260201-001"
  }'
```

**Response**:
```json
{
  "id": 1,
  "invoice_no": "INV-2026-00001",
  "user_email": "staff@example.com",
  "items": [
    {
      "id": 1,
      "product": {...},
      "quantity": 2,
      "unit_price": "800.00",
      "total_price": "1600.00"
    }
  ],
  "subtotal": "2100.00",
  "tax_amount": "210.00",
  "discount": "100.00",
  "total_amount": "2210.00",
  "payment_mode": "CARD",
  "status": "PAID",
  "payment": {
    "method": "CARD",
    "amount": "2210.00",
    "transaction_id": "TXN-20260201-001",
    "status": "SUCCESS"
  },
  "created_at": "2026-02-01T14:30:00Z"
}
```

### Get Sales Summary
```bash
curl "http://localhost:8000/api/v1/sales/sales/sales_summary/?start_date=2026-02-01&end_date=2026-02-28" \
  -H "Authorization: Bearer <token>"
```

**Response**:
```json
{
  "total_sales": 15250.00,
  "total_items_sold": 45,
  "total_tax_collected": 1525.00,
  "total_discount_given": 500.00,
  "number_of_sales": 12,
  "average_sale_value": 1270.83
}
```

### Get Profit Details for a Sale
```bash
curl http://localhost:8000/api/v1/sales/sales/1/profit_details/ \
  -H "Authorization: Bearer <token>"
```

**Response**:
```json
{
  "invoice_no": "INV-2026-00001",
  "total_profit": 600.00,
  "total_revenue": 2210.00,
  "profit_margin_percent": 27.15,
  "items": [
    {
      "product": "Laptop",
      "sku": "LAP-001",
      "quantity": 2,
      "unit_price": "800.00",
      "cost_price": "500.00",
      "profit": 600.00
    }
  ]
}
```

### Cancel a Sale
```bash
curl -X POST http://localhost:8000/api/v1/sales/sales/1/cancel_sale/ \
  -H "Authorization: Bearer <token>"
```

## Business Logic Features

### Automatic Stock Reduction
When a sale is created:
1. Calculate subtotal and tax
2. Create Sale record with auto-generated invoice number
3. Create SaleItem records for each product
4. **Automatically reduce product stock** via ProductService.adjust_stock(OUT)
5. Create Payment record

### Sale Cancellation with Stock Restoration
When a sale is cancelled:
1. Verify sale isn't already cancelled
2. **Automatically restore product stock** via ProductService.adjust_stock(IN)
3. Update sale status to CANCELLED
4. All operations atomic (all-or-nothing)

### Profit Calculation
- **Line Item Profit**: (unit_price - product.cost_price) × quantity
- **Sale Total Profit**: Sum of all line item profits
- **Profit Margin %**: (total_profit / total_revenue) × 100

### Tax Handling
Tax is calculated per product using product's tax_percent:
- Tax per item = quantity × unit_price × product.tax_percent / 100
- Total tax = Sum of all item taxes
- Total amount = subtotal + total_tax - discount

## Services

### SalesService
- `create_sale()` - Create sale with stock reduction
- `cancel_sale()` - Cancel sale with stock restoration
- `get_sale_profit()` - Calculate profit for a sale
- `get_profit_margin_percent()` - Get profit margin percentage

### SalesAnalyticsService
- `get_sales_summary()` - Sales statistics (by date range)
- `get_payment_method_summary()` - Breakdown by payment method
- `get_top_selling_products()` - Top N products by quantity sold
- `get_user_sales_performance()` - Performance metrics per user

## Permissions & Throttling

### Permission Model
- **Authentication Required**: All endpoints require authentication
- **Staff/Admin Only**: Creating/cancelling sales
- **Everyone**: View-only access to summaries (filtered appropriately)

### Throttle Scopes
- `sales`: 100/hour (all sale operations)

## Filtering & Search

### Sale Filtering
- `status`: PAID, PENDING, CANCELLED
- `payment_mode`: CASH, UPI, CARD
- `user`: Filter by staff member who created sale
- `created_at`: Date range filtering

### Search
- By invoice number
- By user email

### Ordering
- By total_amount
- By created_at (default descending)

## Database Optimization

### Indexes
- invoice_no (unique)
- status (for filtering)
- user + created_at (for user sales)
- transaction_id (for payment lookup)
- created_at (for date sorting)

### Query Optimization
- select_related() for sale, user, product
- prefetch_related() for items
- Efficient aggregation for summaries

## Data Validation

1. **Sale Items**: At least one item required
2. **Quantity**: Must be > 0
3. **Prices**: Must be ≥ 0
4. **Discount**: Cannot be negative
5. **Payment Mode**: Must be CASH, UPI, or CARD
6. **Stock Availability**: Verified during sale creation

## Reporting Capabilities

### Sales Summary Report
```
Total Sales Amount
Total Items Sold
Total Tax Collected
Total Discount Given
Number of Transactions
Average Sale Value
```

### Payment Method Report
```
- Payment Method
- Total Amount
- Transaction Count
```

### Product Performance Report
```
- Product Name
- Total Quantity Sold
- Total Revenue
```

### Staff Performance Report
```
- Staff Email
- Total Sales Amount
- Items Sold
- Number of Transactions
- Average Sale Value
```

## Error Handling

### Common Errors

| Scenario | Error | Solution |
|----------|-------|----------|
| Insufficient stock | "Insufficient stock available" | Reduce quantity or add more stock |
| Invalid product | 404 Not Found | Verify product_id exists and is active |
| Cancelled sale | "Sale is already cancelled" | Can't cancel a cancelled sale |
| Missing items | "At least one item required" | Add at least one product |
| Negative quantity | ValidationError | Enter positive quantity |

## Testing

Run all sales tests:
```bash
python manage.py test apps.sales
```

Test coverage includes:
- ✅ Model creation and auto-generation
- ✅ Stock reduction on sale creation
- ✅ Stock restoration on cancellation
- ✅ Profit calculations
- ✅ API CRUD operations
- ✅ Permission enforcement
- ✅ Data validation

## Admin Interface

Access via `/admin/`:
- Create/view/edit sales with inline item editing
- View payment information
- Track sale status
- Search by invoice number or user email
- Filter by status, payment method, date

## Common Workflows

### Workflow 1: Complete a Sale
```
1. POST /api/v1/sales/sales/
   ├─ Stock reduced automatically
   ├─ Invoice generated
   └─ Payment recorded

2. View sale details: GET /api/v1/sales/sales/{id}/
3. Check profit: GET /api/v1/sales/sales/{id}/profit_details/
```

### Workflow 2: Customer Return / Cancel Sale
```
1. POST /api/v1/sales/sales/{id}/cancel_sale/
   ├─ Stock restored automatically
   └─ Status updated to CANCELLED

2. Sale remains in system for audit trail
```

### Workflow 3: Daily Sales Report
```
GET /api/v1/sales/sales/sales_summary/?start_date=2026-02-01&end_date=2026-02-01
```

### Workflow 4: Performance Analytics
```
GET /api/v1/sales/payments/payment_summary/ # By payment method
```

## Limitations & Future Enhancements

### Current Limitations
- Single payment per sale (one-to-one relationship)
- No partial refunds support
- No customer information tracking

### Future Enhancements (Not implemented)
- Customer profiles (part of future CRM)
- Partial refunds/returns
- Payment gateway integration
- Sales commission tracking
- Inventory forecasting based on sales trends
- Seasonal analytics
- Multi-currency support

## Integration Points

### With Product Module
- Stock reduction on sale creation
- Stock restoration on sale cancellation
- Product pricing and tax lookup
- Inventory validation

### With User Module
- Staff member tracking
- Audit trail (who created sale)

---

**Status**: ✅ Production Ready
**Last Updated**: February 1, 2026
