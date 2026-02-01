# Sales & Products Architecture

## System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    REST API Endpoints                    │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  /api/v1/auth/          /api/v1/products/  /api/v1/sales/
│  ├─ register            ├─ products        ├─ sales
│  ├─ login               ├─ categories      ├─ sale-items
│  ├─ logout              ├─ brands          ├─ payments
│  ├─ refresh             ├─ units           
│  └─ me                  ├─ stock           
│                         └─ stock-history   
│                                            
└─────────────────────────────────────────────────────────┘
                            ↓
        ┌───────────────────────────────────────┐
        │     ViewSets & Permission Classes    │
        ├───────────────────────────────────────┤
        │  ProductViewSet      SaleViewSet      │
        │  CategoryViewSet     PaymentViewSet   │
        │  BrandViewSet        SaleItemViewSet  │
        │  UnitViewSet                          │
        └───────────────────────────────────────┘
                            ↓
        ┌───────────────────────────────────────┐
        │      Serializers & Validation        │
        ├───────────────────────────────────────┤
        │  ProductDetailSerializer             │
        │  SaleCreateSerializer                │
        │  StockSerializer                     │
        │  PaymentSerializer                   │
        └───────────────────────────────────────┘
                            ↓
        ┌───────────────────────────────────────┐
        │       Services Business Logic        │
        ├───────────────────────────────────────┤
        │  ProductService                      │
        │    ├─ adjust_stock()                 │
        │    ├─ get_low_stock_products()      │
        │    └─ calculate_inventory_value()   │
        │                                      │
        │  SalesService                        │
        │    ├─ create_sale()                 │
        │    ├─ cancel_sale()                 │
        │    └─ get_sale_profit()             │
        │                                      │
        │  SalesAnalyticsService               │
        │    ├─ get_sales_summary()           │
        │    └─ get_top_selling_products()    │
        └───────────────────────────────────────┘
                            ↓
        ┌───────────────────────────────────────┐
        │          Database Models             │
        ├───────────────────────────────────────┤
        │  Products Module:                    │
        │  ├─ Product                          │
        │  ├─ Category                         │
        │  ├─ Brand                            │
        │  ├─ Unit                             │
        │  ├─ Stock                            │
        │  └─ StockHistory                     │
        │                                      │
        │  Sales Module:                       │
        │  ├─ Sale                             │
        │  ├─ SaleItem                         │
        │  └─ Payment                          │
        └───────────────────────────────────────┘
```

## Data Flow: Creating a Sale

```
Client Request (POST /api/v1/sales/sales/)
        ↓
┌─────────────────────────────────────────┐
│  SaleViewSet.create()                   │
│  - Validate data                        │
│  - Check authentication                 │
└─────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────┐
│  SaleCreateSerializer.create()          │
│  - Calculate totals                     │
│  - Create Sale object                   │
└─────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────┐
│  SalesService.create_sale()             │ [ATOMIC TRANSACTION]
│                                         │
│  ├─ Create SaleItem objects            │
│  ├─ Reduce stock via ProductService    │
│  └─ Create Payment object              │
└─────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────┐
│  ProductService.adjust_stock()          │
│  - Reduce quantity                      │
│  - Create StockHistory record           │
└─────────────────────────────────────────┘
        ↓
Database: Sale, SaleItem, Payment, Stock, StockHistory
        ↓
Response: 201 CREATED (with invoice_no)
```

## Data Flow: Cancelling a Sale

```
Client Request (POST /api/v1/sales/sales/{id}/cancel_sale/)
        ↓
┌─────────────────────────────────────────┐
│  SaleViewSet.cancel_sale()              │
│  - Verify not already cancelled         │
└─────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────┐
│  SalesService.cancel_sale()             │ [ATOMIC TRANSACTION]
│                                         │
│  ├─ Loop through SaleItems             │
│  ├─ Restore stock via ProductService   │
│  └─ Update Sale status                 │
└─────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────┐
│  ProductService.adjust_stock(IN)        │
│  - Add quantity back                    │
│  - Create StockHistory record           │
└─────────────────────────────────────────┘
        ↓
Database: Stock, StockHistory, Sale updated
        ↓
Response: 200 OK (status = CANCELLED)
```

## Database Relationships

```
┌──────────────┐
│   Category   │
└──────┬───────┘
       │ (1:N)
       │
┌──────────────────┐      ┌─────────┐      ┌──────┐
│    Product       │◄─────│  Brand  │      │ Unit │
└────┬─────────────┘      └─────────┘      └──┬───┘
     │ (1:1)                                   │
     │                                         │
┌────────────┐                                 │
│   Stock    │◄────────────────────────────────┘
└──────┬─────┘
       │ (1:N)
       │
┌──────────────────┐
│  StockHistory    │
└──────────────────┘


┌──────────────┐      ┌────────────┐
│   User       │◄─────│   Sale     │
└──────────────┘      └──────┬─────┘
                             │ (1:N)
                             │
                      ┌──────────────┐
                      │  SaleItem    │
                      └──────┬───────┘
                             │
                             ├─────────► Product
                             │
                      ┌──────────────┐
                      │  Payment     │
                      └──────────────┘
```

## Permission & Throttle Model

```
┌─────────────────────────────────────────────────┐
│           Permission Classes                    │
├─────────────────────────────────────────────────┤
│                                                 │
│  IsStaffOrReadOnly                              │
│  ├─ GET: Everyone                              │
│  └─ POST/PATCH/DELETE: STAFF, ADMIN only       │
│                                                 │
│  IsStaff                                        │
│  └─ All operations: STAFF, ADMIN only          │
│                                                 │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│          Throttle Scopes                        │
├─────────────────────────────────────────────────┤
│                                                 │
│  Products Endpoints:                            │
│  ├─ products: 100/hour                         │
│  ├─ product_category: 50/hour                  │
│  ├─ stock_management: 30/hour                  │
│  └─ stock_history: 50/hour                     │
│                                                 │
│  Sales Endpoints:                               │
│  └─ sales: 100/hour                            │
│                                                 │
└─────────────────────────────────────────────────┘
```

## Module Organization

```
backend/
├── core/
│   ├── settings.py          (INSTALLED_APPS, THROTTLES)
│   ├── urls.py              (API routing)
│   └── ...
│
├── apps/
│   ├── users/               (Authentication)
│   │   ├── models.py
│   │   ├── views.py
│   │   ├── serializers.py
│   │   └── ...
│   │
│   ├── products/            (✅ COMPLETE)
│   │   ├── models.py
│   │   ├── views.py
│   │   ├── serializers.py
│   │   ├── services.py
│   │   ├── permissions.py
│   │   ├── admin.py
│   │   ├── tests.py
│   │   ├── urls.py
│   │   └── README.md
│   │
│   ├── sales/               (✅ COMPLETE)
│   │   ├── models.py
│   │   ├── views.py
│   │   ├── serializers.py
│   │   ├── services.py
│   │   ├── admin.py
│   │   ├── tests.py
│   │   ├── urls.py
│   │   └── README.md
│   │
│   ├── purchases/           (⏳ Future)
│   ├── suppliers/           (⏳ Future)
│   ├── branches/            (⏳ Future)
│   ├── reports/             (⏳ Future)
│   ├── forecasting/         (⏳ Future)
│   └── notifications/       (⏳ Future)
│
└── db.sqlite3
```

## Request/Response Flow

```
REQUEST:
  GET /api/v1/products/products/low_stock/
  Headers: Authorization: Bearer <token>
            ↓
  Authentication Check
            ↓
  Permission Check (IsStaffOrReadOnly)
            ↓
  Throttle Check (products: 100/hour)
            ↓
  ViewSet.low_stock() method
            ↓
  Service: ProductService.get_low_stock_products()
            ↓
  Database Query (with select_related, prefetch_related)
            ↓
  Serializer: ProductListSerializer
            ↓
RESPONSE:
  200 OK
  [
    {
      "id": 1,
      "name": "Laptop",
      "sku": "LAP-001",
      "stock_quantity": 3,
      ...
    }
  ]
```

## Stock Movement Lifecycle

```
Product Created
      ↓
Stock Auto-Created (quantity = 0)
      ↓
┌─────────────────────┐
│  Stock Adjustments  │
├─────────────────────┤
│                     │
│  IN (Purchase):     │
│  qty += amount      │
│  HistoryRecord      │
│  ↓                  │
│  OUT (Sale):        │
│  qty -= amount      │
│  HistoryRecord      │
│  ↓                  │
│  ADJUSTMENT:        │
│  qty = new_qty      │
│  HistoryRecord      │
│  ↓                  │
│  TRANSFER:          │
│  qty -= amount      │
│  HistoryRecord      │
│                     │
└─────────────────────┘
      ↓
Complete Audit Trail
(StockHistory)
      ↓
Available for Reporting
```

## Performance Optimization

```
┌─────────────────────────────────────────┐
│      Database Optimization              │
├─────────────────────────────────────────┤
│                                         │
│  Indexes on:                            │
│  ├─ SKU (unique)                       │
│  ├─ invoice_no (unique)                │
│  ├─ status                             │
│  ├─ created_at                         │
│  └─ product + created_at               │
│                                         │
│  Query Optimization:                    │
│  ├─ select_related() for ForeignKey   │
│  ├─ prefetch_related() for M2M        │
│  ├─ .only() for specific fields       │
│  └─ Efficient aggregation             │
│                                         │
│  Pagination:                            │
│  └─ 10 items per page                  │
│                                         │
└─────────────────────────────────────────┘
```

---

This architecture ensures:
✅ Scalability
✅ Maintainability  
✅ Security
✅ Performance
✅ Extensibility
