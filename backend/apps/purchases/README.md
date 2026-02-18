# Purchases Module - API Documentation

## Overview

The Purchases module manages all purchase operations including creating purchase orders from suppliers, tracking payments, and automatically updating inventory stock levels. It integrates seamlessly with the Products module to ensure accurate stock management.

## Features

✅ **Purchase Order Management** - Create, update, and track purchase orders  
✅ **Multi-Item Purchases** - Support for multiple products in a single purchase  
✅ **Automatic Stock Updates** - Stock automatically increases when purchases are created  
✅ **Invoice Generation** - Auto-generated invoice numbers (PUR-YYYY-MM-00001)  
✅ **Payment Tracking** - Track payment status and methods  
✅ **Purchase Cancellation** - Cancel purchases with automatic stock restoration  
✅ **Analytics & Reporting** - Purchase summaries, top suppliers, payment breakdowns  
✅ **Supplier Integration** - Link purchases to suppliers with full supplier management

---

## Models

### Purchase
Main purchase order/invoice model.

**Fields:**
- `invoice_no` - Auto-generated (PUR-2026-02-00001)
- `supplier` - ForeignKey to Supplier
- `user` - User who created the purchase
- `subtotal` - Sum of all item costs
- `tax_amount` - Tax on purchase
- `discount` - Discount applied
- `total_amount` - Final amount (subtotal + tax - discount)
- `payment_mode` - CASH, UPI, BANK, CARD, CHEQUE
- `status` - PAID, PENDING, CANCELLED, PARTIAL
- `purchase_date` - Date of purchase
- `notes` - Additional notes

**Properties:**
- `total_items` - Count of items in purchase
- `total_quantity` - Total quantity of all items

### PurchaseItem
Individual line items in a purchase.

**Fields:**
- `purchase` - ForeignKey to Purchase
- `product` - ForeignKey to Product
- `quantity` - Number of units purchased
- `unit_cost` - Cost per unit from supplier
- `total_cost` - Auto-calculated (quantity × unit_cost)
- `notes` - Item-specific notes

### PurchasePayment
Payment information for a purchase.

**Fields:**
- `purchase` - OneToOne to Purchase
- `method` - Payment method
- `amount` - Payment amount
- `reference_no` - Transaction/reference number
- `status` - SUCCESS, FAILED, PENDING
- `payment_date` - When payment was made
- `notes` - Payment notes

### Supplier
Supplier/vendor information.

**Fields:**
- `name` - Supplier name (unique)
- `contact_person` - Contact person name
- `email` - Email address
- `phone` - Phone number
- `address`, `city`, `state`, `country`, `pincode` - Address details
- `gst_no` - GST number
- `pan_no` - PAN number
- `credit_days` - Credit period allowed
- `is_active` - Active status
- `notes` - Additional notes

---

## API Endpoints

### Purchases

#### **List Purchases**
```http
GET /api/v1/purchases/purchases/
```

**Query Parameters:**
- `status` - Filter by status (PAID, PENDING, CANCELLED, PARTIAL)
- `payment_mode` - Filter by payment mode
- `supplier` - Filter by supplier ID
- `purchase_date` - Filter by date
- `search` - Search invoice_no, supplier name, notes
- `ordering` - Sort by fields (purchase_date, total_amount, created_at)

**Response:**
```json
[
  {
    "id": 1,
    "invoice_no": "PUR-2026-02-00001",
    "supplier": 1,
    "supplier_name": "ABC Suppliers",
    "total_amount": "10500.00",
    "status": "PAID",
    "purchase_date": "2026-02-01",
    "total_items": 3,
    "created_at": "2026-02-01T10:30:00Z"
  }
]
```

#### **Create Purchase**
```http
POST /api/v1/purchases/purchases/
```

**Request Body:**
```json
{
  "supplier": 1,
  "tax_amount": "500.00",
  "discount": "100.00",
  "payment_mode": "BANK",
  "status": "PAID",
  "purchase_date": "2026-02-01",
  "notes": "Monthly stock replenishment",
  "items": [
    {
      "product_id": 5,
      "quantity": 100,
      "unit_cost": "50.00",
      "notes": "Bulk purchase"
    },
    {
      "product_id": 8,
      "quantity": 50,
      "unit_cost": "100.00"
    }
  ],
  "payment_reference_no": "TXN123456",
  "payment_status": "SUCCESS"
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "invoice_no": "PUR-2026-02-00001",
  "supplier": {
    "id": 1,
    "name": "ABC Suppliers",
    "contact_person": "John Doe",
    "phone": "+1234567890",
    "email": "john@abc.com",
    "city": "New York",
    "is_active": true
  },
  "user_email": "staff@company.com",
  "subtotal": "10000.00",
  "tax_amount": "500.00",
  "discount": "100.00",
  "total_amount": "10400.00",
  "payment_mode": "BANK",
  "status": "PAID",
  "purchase_date": "2026-02-01",
  "notes": "Monthly stock replenishment",
  "items": [
    {
      "id": 1,
      "product": 5,
      "product_name": "Laptop",
      "product_sku": "LAP-001",
      "quantity": 100,
      "unit_cost": "50.00",
      "total_cost": "5000.00",
      "notes": "Bulk purchase",
      "created_at": "2026-02-01T10:30:00Z"
    },
    {
      "id": 2,
      "product": 8,
      "product_name": "Mouse",
      "product_sku": "MOU-001",
      "quantity": 50,
      "unit_cost": "100.00",
      "total_cost": "5000.00",
      "notes": "",
      "created_at": "2026-02-01T10:30:00Z"
    }
  ],
  "payment": {
    "id": 1,
    "method": "BANK",
    "amount": "10400.00",
    "reference_no": "TXN123456",
    "status": "SUCCESS",
    "payment_date": "2026-02-01T10:30:00Z",
    "notes": "",
    "created_at": "2026-02-01T10:30:00Z"
  },
  "total_items": 2,
  "total_quantity": 150,
  "created_at": "2026-02-01T10:30:00Z",
  "updated_at": "2026-02-01T10:30:00Z"
}
```

**What Happens:**
1. Purchase record created with auto-generated invoice number
2. Purchase items created for each product
3. **Stock automatically increased** for each product via `ProductService.adjust_stock(IN)`
4. StockHistory records created for audit trail
5. Payment record created

#### **Get Purchase Details**
```http
GET /api/v1/purchases/purchases/{id}/
```

**Response:** Same as create response with full details

#### **Update Purchase**
```http
PATCH /api/v1/purchases/purchases/{id}/
```

**Request Body (only updatable fields):**
```json
{
  "tax_amount": "600.00",
  "discount": "150.00",
  "status": "PARTIAL",
  "notes": "Updated notes"
}
```

**Note:** Updating tax or discount recalculates `total_amount`

#### **Cancel Purchase**
```http
POST /api/v1/purchases/purchases/{id}/cancel_purchase/
```

**Response (200 OK):**
```json
{
  "id": 1,
  "invoice_no": "PUR-2026-02-00001",
  "status": "CANCELLED",
  ...
}
```

**What Happens:**
1. Purchase status set to CANCELLED
2. **Stock automatically decreased** for all items via `ProductService.adjust_stock(OUT)`
3. StockHistory records created for audit trail
4. Payment status set to FAILED (if exists)

#### **Purchase Summary**
```http
GET /api/v1/purchases/purchases/purchase_summary/
```

**Query Parameters:**
- `supplier_id` - Filter by supplier
- `start_date` - Start date (YYYY-MM-DD)
- `end_date` - End date (YYYY-MM-DD)

**Response:**
```json
{
  "total_purchases": 45,
  "total_amount": "125000.00",
  "average_amount": "2777.78",
  "total_items": 1250
}
```

#### **Pending Payments**
```http
GET /api/v1/purchases/purchases/pending_payments/
```

**Response:**
```json
[
  {
    "id": 5,
    "invoice_no": "PUR-2026-02-00005",
    "supplier": 2,
    "supplier_name": "XYZ Traders",
    "total_amount": "5000.00",
    "status": "PENDING",
    "purchase_date": "2026-02-01",
    "total_items": 2,
    "created_at": "2026-02-01T15:00:00Z"
  }
]
```

#### **Top Suppliers**
```http
GET /api/v1/purchases/purchases/top_suppliers/
```

**Query Parameters:**
- `limit` - Number of suppliers (default 10)
- `start_date` - Start date (YYYY-MM-DD)
- `end_date` - End date (YYYY-MM-DD)

**Response:**
```json
[
  {
    "id": 1,
    "name": "ABC Suppliers",
    "total_amount": "50000.00",
    "total_purchases": 15
  },
  {
    "id": 3,
    "name": "XYZ Traders",
    "total_amount": "35000.00",
    "total_purchases": 12
  }
]
```

#### **Monthly Summary**
```http
GET /api/v1/purchases/purchases/monthly_summary/
```

**Query Parameters:**
- `year` - Year (default: current year)
- `month` - Month (default: current month)

**Response:**
```json
{
  "year": 2026,
  "month": 2,
  "total_purchases": 18,
  "total_amount": "85000.00",
  "total_items": 450,
  "average_amount": "4722.22"
}
```

#### **Most Purchased Products**
```http
GET /api/v1/purchases/purchases/most_purchased/
```

**Query Parameters:**
- `limit` - Number of products (default 10)
- `days` - Days to look back (default 30)

**Response:**
```json
[
  {
    "id": 5,
    "name": "Laptop",
    "sku": "LAP-001",
    "total_quantity": 500,
    "total_purchases": 8,
    "total_cost": "250000.00"
  }
]
```

#### **Payment Method Breakdown**
```http
GET /api/v1/purchases/purchases/payment_breakdown/
```

**Query Parameters:**
- `start_date` - Start date (YYYY-MM-DD)
- `end_date` - End date (YYYY-MM-DD)

**Response:**
```json
{
  "CASH": {
    "label": "Cash",
    "count": 12,
    "total_amount": "45000.00"
  },
  "BANK": {
    "label": "Bank Transfer",
    "count": 18,
    "total_amount": "125000.00"
  },
  "UPI": {
    "label": "UPI",
    "count": 8,
    "total_amount": "32000.00"
  }
}
```

---

### Suppliers

#### **List Suppliers**
```http
GET /api/v1/suppliers/suppliers/
```

**Query Parameters:**
- `is_active` - Filter by active status
- `city`, `state`, `country` - Filter by location
- `search` - Search name, contact_person, email, phone, GST
- `ordering` - Sort by name, created_at, city

**Response:**
```json
[
  {
    "id": 1,
    "name": "ABC Suppliers",
    "contact_person": "John Doe",
    "phone": "+1234567890",
    "email": "john@abc.com",
    "city": "New York",
    "is_active": true
  }
]
```

#### **Create Supplier**
```http
POST /api/v1/suppliers/suppliers/
```

**Request Body:**
```json
{
  "name": "New Supplier Ltd",
  "contact_person": "Jane Smith",
  "email": "jane@newsupplier.com",
  "phone": "+9876543210",
  "address": "123 Main St",
  "city": "Chicago",
  "state": "IL",
  "country": "USA",
  "pincode": "60601",
  "gst_no": "GST123456789",
  "pan_no": "ABCDE1234F",
  "credit_days": 30,
  "notes": "Preferred supplier for electronics"
}
```

#### **Get Active Suppliers**
```http
GET /api/v1/suppliers/suppliers/active/
```

**Response:** List of active suppliers only

---

## Usage Examples

### Example 1: Create a Purchase Order

```bash
# Step 1: Get authentication token
curl -X POST http://localhost:8000/api/v1/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "staff@company.com",
    "password": "yourpassword"
  }'

# Step 2: Create purchase (stock auto-increases)
curl -X POST http://localhost:8000/api/v1/purchases/purchases/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "supplier": 1,
    "tax_amount": "500.00",
    "discount": "0.00",
    "payment_mode": "BANK",
    "status": "PAID",
    "items": [
      {
        "product_id": 5,
        "quantity": 100,
        "unit_cost": "50.00"
      }
    ],
    "payment_reference_no": "BANK123456"
  }'
```

### Example 2: Cancel a Purchase (Restore Stock)

```bash
curl -X POST http://localhost:8000/api/v1/purchases/purchases/1/cancel_purchase/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Example 3: Get Purchase Analytics

```bash
# Get monthly summary
curl -X GET "http://localhost:8000/api/v1/purchases/purchases/monthly_summary/?year=2026&month=2" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Get top suppliers
curl -X GET "http://localhost:8000/api/v1/purchases/purchases/top_suppliers/?limit=5" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## Permissions

- **List/Retrieve**: `IsStaffOrReadOnly` - Anyone can read
- **Create/Update/Delete**: `IsStaff` - Only STAFF and ADMIN roles
- **Cancel Purchase**: `IsStaff` - Only STAFF and ADMIN roles

---

## Throttling

- **purchases**: 100 requests per hour
- **suppliers**: 100 requests per hour

---

## Stock Integration

### Automatic Stock Updates

When a purchase is **created**:
1. `PurchaseService.create_purchase()` is called
2. For each item, `ProductService.adjust_stock(operation_type='IN')` is called
3. Stock quantity **increases** by purchased amount
4. `StockHistory` record created with type='IN', reference='Purchase PUR-XXX'

When a purchase is **cancelled**:
1. `PurchaseService.cancel_purchase()` is called
2. For each item, `ProductService.adjust_stock(operation_type='OUT')` is called
3. Stock quantity **decreases** back to original level
4. `StockHistory` record created with type='OUT', reference='Purchase PUR-XXX cancelled'

### Example Flow

```
Initial State:
  Product: Laptop (SKU: LAP-001)
  Stock: 50 units

Create Purchase (100 units):
  ✅ Purchase created (PUR-2026-02-00001)
  ✅ Stock updated: 50 + 100 = 150 units
  ✅ StockHistory: type=IN, quantity=100, reference="Purchase PUR-2026-02-00001"

Cancel Purchase:
  ✅ Purchase status: CANCELLED
  ✅ Stock restored: 150 - 100 = 50 units
  ✅ StockHistory: type=OUT, quantity=100, reference="Purchase PUR-2026-02-00001 cancelled"
```

---

## Testing

Run tests:
```bash
python manage.py test apps.purchases apps.suppliers -v 2
```

Test coverage includes:
- ✅ Purchase model validation
- ✅ Invoice number auto-generation
- ✅ Purchase creation with stock update
- ✅ Purchase cancellation with stock restoration
- ✅ Multi-item purchase handling
- ✅ Payment tracking
- ✅ Supplier CRUD operations
- ✅ Analytics endpoints

---

## Error Handling

Common errors:

**400 Bad Request:**
```json
{
  "items": ["At least one item is required"]
}
```

**400 Bad Request (Cancel already cancelled):**
```json
{
  "error": "Purchase is already cancelled"
}
```

**404 Not Found:**
```json
{
  "detail": "Not found."
}
```

**403 Forbidden (Non-staff trying to create):**
```json
{
  "detail": "You do not have permission to perform this action."
}
```

---

## Best Practices

1. **Always include items** when creating a purchase
2. **Verify stock levels** before making sales (purchases increase stock)
3. **Use cancel endpoint** instead of deleting to maintain audit trail
4. **Include payment reference numbers** for tracking
5. **Set appropriate status** (PAID/PENDING/PARTIAL) based on payment
6. **Monitor pending payments** regularly using `/pending_payments/` endpoint
7. **Use analytics endpoints** for business insights

---

## Related Modules

- **Products** - Product catalog and stock management
- **Suppliers** - Supplier information and management
- **Sales** - Sales operations (decreases stock)
- **Users** - Authentication and user management

---

## Next Steps

After implementation:

1. Run migrations:
   ```bash
   python manage.py makemigrations apps.suppliers apps.purchases
   python manage.py migrate
   ```

2. Create test suppliers via admin or API

3. Test purchase creation and verify stock updates

4. Monitor analytics for business insights

5. Set up regular reports for pending payments

---

**Module Version:** 1.0.0  
**Last Updated:** February 2026  
**Status:** ✅ Production Ready
