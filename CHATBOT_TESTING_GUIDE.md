# Complete Testing Guide - Chatbot System

## 📋 Table of Contents
1. [Quick Start Testing](#quick-start-testing)
2. [cURL Testing Scripts](#curl-testing-scripts)
3. [Integration Testing Scenarios](#integration-testing-scenarios)
4. [Postman Collection](#postman-collection)
5. [Debugging Tips](#debugging-tips)

---

## 🚀 Quick Start Testing

### Prerequisites
1. Backend running on http://localhost:5000
2. Frontend running on http://localhost:5173
3. MongoDB connected
4. Sample products in database

### Step 1: Verify Backend Health
```bash
curl http://localhost:5000/api/chatbot/health
```

**Expected Response:**
```json
{
  "status": "ok",
  "chatbot": "operational",
  "timestamp": "2024-05-20T10:30:00Z"
}
```

### Step 2: Create Test User
Register at http://localhost:5173/register
- Email: testuser@example.com
- Password: TestPass123!

### Step 3: Create Test Product (Admin)
Login with admin account → Product Management → Add Product:
- Name: "Data Science 101"
- Price: 99.99
- Category: "Data Science"
- Description: "Learn data science fundamentals"
- Stock: 10

### Step 4: Test Basic Conversation
Open chatbot widget (💬 button)

Send message: "Show me data science courses"

**Expected Result:**
- "Found 1 service" message appears
- "Data Science 101" product card appears
- Price shows: $99.99

---

## 🔧 cURL Testing Scripts

### Test 1: Search Products
```bash
curl -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "message": "Show me essay writing services"
  }' | jq
```

**Expected Response:**
```json
{
  "type": "cards",
  "reply": "Found X services matching \"essay writing\".",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Essay Writing",
      "price": 49.99,
      "description": "...",
      "rating": 4.5
    }
  ],
  "success": true,
  "timestamp": "2024-05-20T10:30:00Z"
}
```

### Test 2: Get Authentication Token

First, register:
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPass123!",
    "name": "Test User"
  }' | jq
```

Then login:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "TestPass123!"
  }' | jq
```

**Expected Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "507f...",
    "email": "testuser@example.com",
    "name": "Test User",
    "role": "USER"
  }
}
```

**Save token:** 
```bash
export TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Test 3: Add to Cart
```bash
curl -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Add 2 data science courses to my cart"
  }' | jq
```

**Expected Response:**
```json
{
  "type": "text",
  "reply": "✅ Added 2x Data Science 101 to your cart!",
  "success": true
}
```

### Test 4: View Cart
```bash
curl -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Show me my cart"
  }' | jq
```

**Expected Response:**
```json
{
  "type": "cart_view",
  "reply": "Here's your cart:",
  "data": {
    "items": [
      {
        "_id": "507f...",
        "name": "Data Science 101",
        "price": 99.99,
        "quantity": 2,
        "subtotal": 199.98
      }
    ],
    "subtotal": 199.98,
    "tax": 15.99,
    "total": 215.97
  },
  "success": true
}
```

### Test 5: Initiate Checkout
```bash
curl -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "I want to checkout"
  }' | jq
```

**Expected Response:**
```json
{
  "type": "checkout_form",
  "reply": "Please provide your details:",
  "data": {
    "cartTotal": 215.97,
    "itemCount": 2,
    "requiredFields": ["email", "phone", "address", "city", "postal", "state"]
  },
  "success": true
}
```

### Test 6: Complete Checkout
```bash
curl -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "My email is testuser@example.com, phone 5551234567, address 123 Main St, city New York, state NY, postal 10001"
  }' | jq
```

**Expected Response:**
```json
{
  "type": "order_placed",
  "reply": "✅ Order #507f1f77bcf86cd799439011 placed!\nTotal: $215.97",
  "data": {
    "orderId": "507f1f77bcf86cd799439011",
    "total": 215.97,
    "itemCount": 2
  },
  "success": true
}
```

**Save order ID:**
```bash
export ORDER_ID="507f1f77bcf86cd799439011"
```

### Test 7: Track Order
```bash
curl -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Where is my order"
  }' | jq
```

**Expected Response:**
```json
{
  "type": "order_tracking",
  "reply": "Here's your order status:",
  "data": {
    "orderId": "507f1f77bcf86cd799439011",
    "status": "PENDING",
    "createdAt": "2024-05-20T10:30:00Z",
    "timeline": [
      {
        "status": "ORDER_PLACED",
        "timestamp": "2024-05-20T10:30:00Z",
        "note": "Order confirmed"
      },
      {
        "status": "PROCESSING",
        "timestamp": null,
        "note": "Awaiting processing"
      }
    ]
  },
  "success": true
}
```

### Test 8: Create Product (Admin Only)
```bash
# First, set admin token
export ADMIN_TOKEN="eyJhbGciOi..."

curl -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "message": "Create a new product called Database Design priced at $149.99 in the Databases category"
  }' | jq
```

**Expected Response:**
```json
{
  "type": "text",
  "reply": "✅ Product 'Database Design' created successfully!",
  "success": true
}
```

### Test 9: Generate SEO (Admin Only)
```bash
curl -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "message": "Generate SEO metadata for Data Science 101"
  }' | jq
```

**Expected Response:**
```json
{
  "type": "seo_generated",
  "reply": "✅ SEO metadata generated (Draft):",
  "data": {
    "seo": {
      "pageTitle": "Data Science 101 - Buy Online | AssignPro",
      "metaDescription": "Learn data science fundamentals. Professional online course.",
      "keywords": ["data science", "101", "online course"],
      "schema": {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": "Data Science 101",
        "price": "99.99"
      }
    },
    "note": "These are generated suggestions. Review before publishing."
  },
  "success": true
}
```

### Test 10: Hallucination Prevention - Price Mismatch
```bash
curl -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "I want to buy Data Science 101 for $0.99"
  }' | jq
```

**Expected Response:**
```json
{
  "type": "text",
  "reply": "The actual price is $99.99. Would you like to continue?",
  "actualPrice": 99.99,
  "success": false
}
```

### Test 11: Permission Denied - Non-Admin Delete
```bash
curl -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Delete the Data Science 101 course"
  }' | jq
```

**Expected Response:**
```json
{
  "type": "auth",
  "reply": "🔐 Admin access required to perform this action.",
  "success": false
}
```

### Test 12: Stock Overflow Prevention
```bash
curl -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Add 9999 Data Science 101 courses to my cart"
  }' | jq
```

**Expected Response:**
```json
{
  "type": "text",
  "reply": "❌ Only 10 units available.",
  "success": false
}
```

### Test 13: Get Analytics (Admin Only)
```bash
curl "http://localhost:5000/api/chatbot/analytics?days=1" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq
```

**Expected Response:**
```json
{
  "period": "Last 1 day(s)",
  "analysis": {
    "totalActions": 42,
    "byStatus": {
      "success": 38,
      "error": 3,
      "denied": 1
    },
    "byAction": {
      "intent_detection": 42,
      "tool_execution_search_products": 8,
      "tool_execution_add_to_cart": 6,
      "permission_denied": 1
    },
    "errors": [
      {
        "action": "tool_execution_search_products",
        "error": "Query returned no results",
        "count": 1
      }
    ],
    "deniedActions": [
      {
        "action": "delete_product",
        "count": 1,
        "reason": "Admin access required"
      }
    ],
    "hallucinations": []
  }
}
```

---

## 🧪 Integration Testing Scenarios

### Scenario 1: Full Customer Journey
**Goal:** Complete end-to-end purchase flow

**Steps:**
1. ✅ Register new user
2. ✅ Search for products
3. ✅ View product details
4. ✅ Add to cart
5. ✅ View cart
6. ✅ Checkout
7. ✅ Place order
8. ✅ Track order

**Test Script:**
```bash
#!/bin/bash

echo "=== Scenario 1: Full Customer Journey ==="

# 1. Register
echo "1. Registering user..."
REGISTER=$(curl -s -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "journey@example.com",
    "password": "JourneyTest123!",
    "name": "Journey User"
  }')

echo $REGISTER | jq

# 2. Login
echo "2. Logging in..."
LOGIN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "journey@example.com",
    "password": "JourneyTest123!"
  }')

TOKEN=$(echo $LOGIN | jq -r '.token')
echo "Token: $TOKEN"

# 3. Search
echo "3. Searching for products..."
curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"Show me essay writing"}' | jq '.reply'

# 4. Add to cart
echo "4. Adding to cart..."
curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"Add essay writing to my cart"}' | jq '.reply'

# 5. View cart
echo "5. Viewing cart..."
curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"Show my cart"}' | jq '.data'

# 6. Checkout
echo "6. Initiating checkout..."
curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"I want to checkout"}' | jq '.reply'

# 7. Place order
echo "7. Placing order..."
ORDER=$(curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "My email is journey@example.com, phone 5551234567, address 123 Test St, city Test City, state TS, postal 12345"
  }')

echo $ORDER | jq '.reply'
ORDER_ID=$(echo $ORDER | jq -r '.data.orderId')

# 8. Track order
echo "8. Tracking order..."
curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"Track my order"}' | jq '.data.status'

echo "=== Scenario Complete ==="
```

### Scenario 2: Admin Product Management
**Goal:** Test admin product creation, update, and deletion

**Steps:**
1. ✅ Admin login
2. ✅ Create product
3. ✅ Update product
4. ✅ Generate SEO
5. ✅ Delete product (with confirmation)

**Test Script:**
```bash
#!/bin/bash

echo "=== Scenario 2: Admin Product Management ==="

# 1. Get admin token (assume admin already exists)
echo "1. Admin login..."
ADMIN_LOGIN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "AdminPass123!"
  }')

ADMIN_TOKEN=$(echo $ADMIN_LOGIN | jq -r '.token')
echo "Admin Token: $ADMIN_TOKEN"

# 2. Create product
echo "2. Creating product..."
CREATE=$(curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "message": "Create a new product called Advanced Statistics priced at $199.99"
  }')

echo $CREATE | jq '.reply'

# 3. Update product
echo "3. Updating product..."
UPDATE=$(curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "message": "Update Advanced Statistics price to $179.99"
  }')

echo $UPDATE | jq '.reply'

# 4. Generate SEO
echo "4. Generating SEO..."
SEO=$(curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "message": "Generate SEO for Advanced Statistics"
  }')

echo $SEO | jq '.data.seo.pageTitle'

# 5. Delete product
echo "5. Deleting product..."
DELETE=$(curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "message": "Delete Advanced Statistics"
  }')

# Should return confirmation
echo $DELETE | jq '.'

# 6. Confirm deletion
echo "6. Confirming deletion..."
CONFIRM=$(curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "message": "confirm delete",
    "confirmationAction": "delete_product",
    "confirmationItemId": "'$PRODUCT_ID'"
  }')

echo $CONFIRM | jq '.reply'

echo "=== Scenario Complete ==="
```

### Scenario 3: Hallucination Prevention
**Goal:** Verify all hallucination safeguards work

**Tests:**
1. ✅ Price mismatch detection
2. ✅ Stock overflow prevention
3. ✅ Fake order tracking
4. ✅ Permission violation attempts
5. ✅ Invalid product creation

```bash
#!/bin/bash

echo "=== Scenario 3: Hallucination Prevention ==="

export TOKEN="your_token_here"

# 1. Price mismatch
echo "1. Testing price mismatch..."
curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"Buy essay writing for $0.99"}' | jq '.reply'

# 2. Stock overflow
echo "2. Testing stock overflow..."
curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"Add 99999 essays to cart"}' | jq '.reply'

# 3. Fake order ID
echo "3. Testing fake order tracking..."
curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"Track my order XYZ123"}' | jq '.reply'

# 4. Permission check
echo "4. Testing permission denial..."
curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"Create a new product"}' | jq '.reply'

# 5. Invalid product data
echo "5. Testing validation error..."
curl -s -X POST http://localhost:5000/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message":"Create product with empty name and negative price"}' | jq '.errors'

echo "=== Scenario Complete ==="
```

---

## 📮 Postman Collection

### Import Instructions
1. Open Postman
2. Click "Import"
3. Paste the JSON below
4. Click "Import"

### Postman Collection JSON
```json
{
  "info": {
    "name": "Chatbot API",
    "description": "Complete Chatbot API Test Suite",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Auth",
      "item": [
        {
          "name": "Register",
          "request": {
            "method": "POST",
            "header": ["Content-Type: application/json"],
            "body": {
              "mode": "raw",
              "raw": "{\"email\":\"test@example.com\",\"password\":\"Test123!\",\"name\":\"Test User\"}"
            },
            "url": "http://localhost:5000/api/auth/register"
          }
        },
        {
          "name": "Login",
          "request": {
            "method": "POST",
            "header": ["Content-Type: application/json"],
            "body": {
              "mode": "raw",
              "raw": "{\"email\":\"test@example.com\",\"password\":\"Test123!\"}"
            },
            "url": "http://localhost:5000/api/auth/login"
          }
        }
      ]
    },
    {
      "name": "Chatbot",
      "item": [
        {
          "name": "Health Check",
          "request": {
            "method": "GET",
            "url": "http://localhost:5000/api/chatbot/health"
          }
        },
        {
          "name": "Search Products",
          "request": {
            "method": "POST",
            "header": [
              "Content-Type: application/json",
              "Authorization: Bearer {{token}}"
            ],
            "body": {
              "mode": "raw",
              "raw": "{\"message\":\"Show me essay writing\"}"
            },
            "url": "http://localhost:5000/api/chatbot/message"
          }
        },
        {
          "name": "Add to Cart",
          "request": {
            "method": "POST",
            "header": [
              "Content-Type: application/json",
              "Authorization: Bearer {{token}}"
            ],
            "body": {
              "mode": "raw",
              "raw": "{\"message\":\"Add 2 essay writing to my cart\"}"
            },
            "url": "http://localhost:5000/api/chatbot/message"
          }
        },
        {
          "name": "View Cart",
          "request": {
            "method": "POST",
            "header": [
              "Content-Type: application/json",
              "Authorization: Bearer {{token}}"
            ],
            "body": {
              "mode": "raw",
              "raw": "{\"message\":\"Show my cart\"}"
            },
            "url": "http://localhost:5000/api/chatbot/message"
          }
        },
        {
          "name": "Checkout",
          "request": {
            "method": "POST",
            "header": [
              "Content-Type: application/json",
              "Authorization: Bearer {{token}}"
            ],
            "body": {
              "mode": "raw",
              "raw": "{\"message\":\"Checkout\"}"
            },
            "url": "http://localhost:5000/api/chatbot/message"
          }
        },
        {
          "name": "Place Order",
          "request": {
            "method": "POST",
            "header": [
              "Content-Type: application/json",
              "Authorization: Bearer {{token}}"
            ],
            "body": {
              "mode": "raw",
              "raw": "{\"message\":\"Email test@example.com, phone 5551234567, address 123 Main, city Test, state TS, postal 12345\"}"
            },
            "url": "http://localhost:5000/api/chatbot/message"
          }
        },
        {
          "name": "Track Order",
          "request": {
            "method": "POST",
            "header": [
              "Content-Type: application/json",
              "Authorization: Bearer {{token}}"
            ],
            "body": {
              "mode": "raw",
              "raw": "{\"message\":\"Track my order\"}"
            },
            "url": "http://localhost:5000/api/chatbot/message"
          }
        }
      ]
    }
  ]
}
```

---

## 🐛 Debugging Tips

### Issue: "Server is unreachable"

**Solution:**
```bash
# 1. Check backend is running
netstat -an | grep 5000

# 2. Check logs
tail -f server/logs/chatbot-*.log

# 3. Check MongoDB
mongosh --eval "db.adminCommand('ping')"

# 4. Restart backend
cd server && npm run start
```

### Issue: "Unauthorized" errors

**Solution:**
```bash
# 1. Verify token
echo $TOKEN

# 2. Check token expiry
jwt-decode $TOKEN

# 3. Get new token
export TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!"}' | jq -r '.token')
```

### Issue: "Product not found"

**Solution:**
```bash
# 1. Check products exist
curl -s http://localhost:5000/api/products | jq '.[] | .name'

# 2. Create test product
curl -s -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "name":"Test Product",
    "price":99.99,
    "description":"Test",
    "category":"Test"
  }'
```

### Issue: "Cart is empty"

**Solution:**
```bash
# 1. Check user cart
curl -s http://localhost:5000/api/users/me \
  -H "Authorization: Bearer $TOKEN" | jq '.cart'

# 2. Add product
curl -s -X POST http://localhost:5000/api/cart \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "productId":"507f1f77bcf86cd799439011",
    "quantity":1
  }'
```

### Issue: Admin actions denied

**Solution:**
```bash
# 1. Check user role
curl -s http://localhost:5000/api/users/me \
  -H "Authorization: Bearer $TOKEN" | jq '.role'

# 2. Update user to ADMIN (in MongoDB)
db.users.updateOne({_id: ObjectId("...")}, {$set: {role: "ADMIN"}})

# 3. Login again with admin account
```

### Enable Debug Logging

**Add to orchestrator.js:**
```javascript
const DEBUG = process.env.DEBUG_CHATBOT === 'true';

if (DEBUG) {
  console.log('Message:', message);
  console.log('Intent:', intent);
  console.log('Params:', params);
  console.log('Response:', response);
}
```

**Run with debug:**
```bash
DEBUG_CHATBOT=true npm run start
```

---

## ✅ Test Checklist

- [ ] Health check returns 200
- [ ] User registration works
- [ ] User login returns token
- [ ] Search returns products
- [ ] Add to cart works
- [ ] View cart works
- [ ] Checkout flow works
- [ ] Order placement works
- [ ] Order tracking works
- [ ] Admin can create products
- [ ] Admin can update products
- [ ] Admin can delete products
- [ ] SEO generation works
- [ ] Price mismatch prevented
- [ ] Stock overflow prevented
- [ ] Permissions enforced
- [ ] Validation errors shown
- [ ] Logs are created
- [ ] Analytics available
- [ ] Hallucination attempts blocked

---

**Total Test Coverage: 20 critical scenarios**
