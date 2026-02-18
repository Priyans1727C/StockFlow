# 🚀 Purchases & Suppliers Module - Quick Start Guide

## ⚡ Fast Track Setup (5 Minutes)

### Step 1: Run Migrations (1 min)
```bash
cd backend
python manage.py makemigrations apps.suppliers apps.purchases
python manage.py migrate
```

### Step 2: Start Server (30 sec)
```bash
# Terminal 1: Django server
python manage.py runserver

# Terminal 2: Celery worker (for async tasks)
celery -A core worker -l info
```

### Step 3: Login as Staff (30 sec)
```bash
curl -X POST http://localhost:8000/api/v1/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "email": "your-staff@email.com",
    "password": "yourpassword"
  }'

# Save the access token from response
```

### Step 4: Create Your First Supplier (1 min)
```bash
curl -X POST http://localhost:8000/api/v1/suppliers/suppliers/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "ABC Electronics",
    "contact_person": "John Doe",
    "email": "john@abc.com",
    "phone": "+1234567890",
    "city": "New York",
    "credit_days": 30
  }'

# Note the supplier ID from response (e.g., "id": 1)
```

### Step 5: Create Your First Purchase (2 min)

**Important:** Make sure you have products in your database first!

```bash
# Create a purchase with automatic stock increase
curl -X POST http://localhost:8000/api/v1/purchases/purchases/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "supplier": 1,
    "tax_amount": "50.00",
    "discount": "0.00",
    "payment_mode": "BANK",
    "status": "PAID",
    "items": [
      {
        "product_id": 1,
        "quantity": 100,
        "unit_cost": "50.00"
      }
    ],
    "payment_reference_no": "BANK123456"
  }'
```

**What happened:**
- ✅ Purchase created with invoice PUR-2026-02-00001
- ✅ Product #1 stock increased by 100 units
- ✅ StockHistory record created
- ✅ Payment record created

### Step 6: Verify Stock Increased (30 sec)
```bash
# Check product stock
curl http://localhost:8000/api/v1/products/products/1/ | json_pp

# Look for "stock_quantity": 100 (or current + 100)
```

---

## 🎯 Common Operations

### View All Purchases
```bash
curl http://localhost:8000/api/v1/purchases/purchases/ | json_pp
```

### View Purchase Details
```bash
curl http://localhost:8000/api/v1/purchases/purchases/1/ | json_pp
```

### Cancel Purchase (Stock Restores Automatically)
```bash
curl -X POST http://localhost:8000/api/v1/purchases/purchases/1/cancel_purchase/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Get Purchase Statistics
```bash
curl http://localhost:8000/api/v1/purchases/purchases/purchase_summary/ | json_pp
```

### Get Top Suppliers
```bash
curl http://localhost:8000/api/v1/purchases/purchases/top_suppliers/ | json_pp
```

### Get Monthly Summary
```bash
curl "http://localhost:8000/api/v1/purchases/purchases/monthly_summary/?year=2026&month=2" | json_pp
```

---

## 📊 Testing Your Setup

### Test 1: Stock Increases on Purchase
```bash
# 1. Check current stock
curl http://localhost:8000/api/v1/products/products/1/ | grep stock_quantity
# Output: "stock_quantity": 50

# 2. Create purchase
curl -X POST http://localhost:8000/api/v1/purchases/purchases/ \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"supplier": 1, "items": [{"product_id": 1, "quantity": 100, "unit_cost": "50"}], "payment_mode": "CASH", "status": "PAID"}'

# 3. Check stock again
curl http://localhost:8000/api/v1/products/products/1/ | grep stock_quantity
# Output: "stock_quantity": 150  ✅ (50 + 100)
```

### Test 2: Stock Restores on Cancellation
```bash
# 1. Cancel the purchase
curl -X POST http://localhost:8000/api/v1/purchases/purchases/1/cancel_purchase/ \
  -H "Authorization: Bearer TOKEN"

# 2. Check stock again
curl http://localhost:8000/api/v1/products/products/1/ | grep stock_quantity
# Output: "stock_quantity": 50  ✅ (back to original)
```

---

## 🧪 Run Tests

```bash
# Test suppliers
python manage.py test apps.suppliers -v 2

# Test purchases
python manage.py test apps.purchases -v 2

# Test everything
python manage.py test apps.suppliers apps.purchases apps.products apps.sales -v 2
```

---

## 📱 Using Django Admin

1. Go to: `http://localhost:8000/admin/`

2. Navigate to:
   - **Suppliers → Suppliers** - Manage suppliers
   - **Purchases → Purchases** - View/edit purchases
   - **Purchases → Purchase items** - View items
   - **Purchases → Purchase payments** - View payments

3. When editing a Purchase, you can:
   - Add items inline
   - View/edit payment details
   - See calculated totals

---

## 🔍 Troubleshooting

### Issue: "Supplier does not exist"
**Solution:** Create a supplier first using the API or admin

### Issue: "Product does not exist"
**Solution:** Create products first in the Products module

### Issue: Stock not updating
**Solution:** Check:
1. ProductService is being called (check logs)
2. Stock record exists for the product
3. Transaction completed successfully (check for errors)

### Issue: "Not authenticated"
**Solution:** Include JWT token in Authorization header:
```bash
-H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## 📖 Full Documentation

- **Purchases API:** [apps/purchases/README.md](apps/purchases/README.md)
- **Implementation:** [apps/purchases/IMPLEMENTATION_SUMMARY.md](apps/purchases/IMPLEMENTATION_SUMMARY.md)
- **Suppliers API:** [apps/suppliers/README.md](apps/suppliers/README.md)
- **System Architecture:** [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md)

---

## 🎓 Learning Path

1. **Day 1:** Create suppliers and understand the model
2. **Day 2:** Create simple purchases (single item)
3. **Day 3:** Create multi-item purchases
4. **Day 4:** Test purchase cancellation and stock restoration
5. **Day 5:** Explore analytics endpoints
6. **Day 6:** Integrate with Sales module

---

## 💡 Pro Tips

1. **Always verify stock** after purchases using:
   ```bash
   curl http://localhost:8000/api/v1/products/products/{id}/stock_history/
   ```

2. **Monitor pending payments** regularly:
   ```bash
   curl http://localhost:8000/api/v1/purchases/purchases/pending_payments/
   ```

3. **Use analytics** for business insights:
   ```bash
   curl http://localhost:8000/api/v1/purchases/purchases/payment_breakdown/
   ```

4. **Check supplier performance**:
   ```bash
   curl http://localhost:8000/api/v1/purchases/purchases/top_suppliers/
   ```

---

## 🚀 Production Checklist

Before deploying to production:

- [ ] Run all tests: `python manage.py test`
- [ ] Run migrations: `python manage.py migrate`
- [ ] Create initial suppliers via admin
- [ ] Test purchase creation with real data
- [ ] Verify stock integration works
- [ ] Set up monitoring for pending payments
- [ ] Configure email notifications (optional)
- [ ] Set up backups for database
- [ ] Review throttle limits in settings
- [ ] Set DEBUG=False in production

---

## 📞 Need Help?

- Check the [README.md](apps/purchases/README.md) for detailed API docs
- Review [IMPLEMENTATION_SUMMARY.md](apps/purchases/IMPLEMENTATION_SUMMARY.md) for features
- Check [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) for data flows
- Run tests to see working examples

---

**You're all set!** 🎉

The Purchases and Suppliers modules are ready to use. Start by creating suppliers, then create purchases and watch your stock levels update automatically!
