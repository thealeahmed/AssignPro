# Assignment Pro - Production Chatbot System Design

## Executive Summary
This document outlines a production-ready chatbot system that powers the Assignment Pro website. The chatbot is designed as a **tool-driven, database-backed assistant** that manages the entire website experience without hallucinations.

---

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (React)                          │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ ChatbotWidget (enhanced)                              │   │
│  │ - Message input & display                             │   │
│  │ - Response rendering (text, cards, forms, confirmations) │
│  │ - Loading & error states                              │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↓ HTTP/WebSocket
┌─────────────────────────────────────────────────────────────┐
│              BACKEND (Express + Node.js)                    │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Chat Orchestrator (/api/chatbot/message)             │  │
│  │ - Receives message                                   │  │
│  │ - Calls AI with system prompt                        │  │
│  │ - Extracts intent & tool calls                       │  │
│  │ - Routes to appropriate handler                      │  │
│  └──────────────────────────────────────────────────────┘  │
│                          ↓                                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Intent Router                                        │  │
│  │ - Classifies user intent                             │  │
│  │ - Validates tool parameters                          │  │
│  │ - Routes to specific handler                         │  │
│  └──────────────────────────────────────────────────────┘  │
│           ↓             ↓            ↓           ↓         │
│  ┌────────────────┬──────────────┬──────────┬──────────┐   │
│  │ Product Manager│ Order Manager│ Cart Mgr │ SEO Gen  │   │
│  │ (CRUD + search)│ (workflow)   │(add/upd) │(safeguard)  │
│  └────────────────┴──────────────┴──────────┴──────────┘   │
│           ↓             ↓            ↓           ↓         │
│  ┌────────────────────────────────────────────────────┐   │
│  │ DATABASE LAYER                                     │   │
│  │ - Products, Orders, Users, Cart, Discounts        │   │
│  └────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌────────────────────────────────────────────────────┐   │
│  │ Validation & Safety Layer                          │   │
│  │ - Input sanitization                               │   │
│  │ - Permission checks                                │   │
│  │ - Database value verification                      │   │
│  │ - Hallucination detection                          │   │
│  └────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Data Flow Examples

### Example 1: Place Order (with confirmations)
```
User: "I want to order Data Science for $99"
  ↓
ChatOrchestrator receives message
  ↓
AI detects intent: order_creation
Extracts: { serviceId/name, quantity, intent: 'order_creation' }
  ↓
OrderManager.initiateCheckout()
  - Validates product exists in DB
  - Validates price matches DB price
  - Gets real cart total from DB
  ↓
Response: Confirmation form showing:
  - Product name (from DB)
  - Price (from DB)
  - Shipping address fields
  - "Confirm Order?" button
  ↓
User confirms
  ↓
OrderManager.completeOrder()
  - Creates Order document
  - Updates Order status to PENDING
  - Clears cart
  ↓
Response: "Order placed! Order ID: #12345"
```

### Example 2: Generate SEO (with validation)
```
User: "Generate SEO for Data Science Course"
  ↓
ChatOrchestrator receives message
  ↓
Permission check: Is user ADMIN?
  - If not: Return "Admin access required"
  ↓
AI detects intent: generate_seo
Extracts: { productName: 'Data Science Course' }
  ↓
SEOGenerator.validateAndGenerate()
  - Find product by name in DB
  - If not found: Return "Product not found"
  - If found: Generate SEO only from product's real fields
  ↓
Database update: Save SEO data
  ↓
Response: "✅ SEO generated for Data Science Course"
         with actual generated data
```

---

## 3. Intent Classification

The chatbot recognizes these intents:

| Intent | Parameters | Auth | DB Checks | Response Type |
|--------|-----------|------|-----------|--------------|
| `browse_products` | query, category, filters | Optional | Product lookup | Text + Cards |
| `search_products` | query | Optional | Product search | Text + Cards |
| `show_recommendations` | (none) | Required | User history | Cards |
| `view_product_details` | productId/name | Optional | DB lookup | Detailed card |
| `add_to_cart` | productId, quantity | Required | Product exists | Confirmation |
| `update_cart` | productId, quantity | Required | Product exists | Updated cart display |
| `view_cart` | (none) | Required | Get user cart | Cart summary |
| `checkout_init` | (none) | Required | Get cart + user | Checkout form |
| `checkout_complete` | address, payment, email | Required | All fields valid | Order confirmation |
| `track_order` | orderId | Required | Order owner check | Order status |
| `create_product` | name, desc, price, etc | Admin only | Validation | Confirmation + details |
| `update_product` | productId, fields | Admin only | Product exists | Updated details |
| `delete_product` | productId | Admin only | Confirmation step | Deletion confirm |
| `generate_seo` | productId/name | Admin only | Product exists | SEO data display |
| `update_seo_field` | productId, field, value | Admin only | Field validation | Updated SEO |
| `order_tracking` | orderId | Auth | Owner verification | Tracking info |
| `general_inquiry` | (any) | Optional | N/A | AI response |

---

## 4. Hallucination Prevention Strategy

### Rule 1: Never Invent Facts
**What could go wrong:**
- Bot claims a product has a price that's in the user's head, not the DB
- Bot invents an order status
- Bot makes up a discount

**How we prevent it:**
```javascript
// ❌ BAD: Hallucination
const price = userMessage.includes("$99") ? 99 : product.price;

// ✅ GOOD: Only use DB
const price = product.price; // Always from DB
if (price !== userSuggestedPrice) {
  return "The actual price is $" + price + ". Continue?";
}
```

### Rule 2: Validate Every State Change
**What could go wrong:**
- Bot adds product to cart that was just deleted
- Bot places order with quantity that exceeds stock
- Bot updates SEO field that doesn't exist

**How we prevent it:**
```javascript
// BEFORE any state change:
1. Fetch current record from DB
2. Verify it hasn't changed since user spoke
3. Validate all business rules
4. Ask for confirmation if destructive
5. Only THEN make the change
```

### Rule 3: Request Confirmation for Destructive Actions
**What could go wrong:**
- User says "delete product" and bot deletes it immediately
- Bot misunderstands user intent and modifies data

**How we prevent it:**
```javascript
if (action === 'delete_product') {
  return {
    type: 'confirmation',
    message: `Delete "${product.name}"? (${product.price}$). Type "confirm delete" to proceed.`
  };
}
// Only delete after explicit confirmation in follow-up message
```

### Rule 4: Separate Known Facts from Generated Suggestions
**What could go wrong:**
- Bot claims "This SEO title will definitely rank on Google" (false claim)
- Bot presents generated metadata as if it's from an external source

**How we prevent it:**
```javascript
return {
  type: 'seo_generated',
  message: `✅ SEO metadata auto-generated (draft):`,
  data: {
    title: "...", // marked as "suggested, not verified"
    note: "These are generated suggestions. Review before publishing."
  }
};
```

### Rule 5: Clarify Ambiguous Requests
**What could go wrong:**
- User says "Update my order" and bot doesn't know which order
- Bot tries to place order but doesn't know the shipping address

**How we prevent it:**
```javascript
// If ambiguous:
return {
  type: 'clarification',
  message: `I found multiple orders. Which one? (ID: #123, #456)`,
  buttons: [
    { label: 'Order #123', action: 'select_order', id: '123' },
    { label: 'Order #456', action: 'select_order', id: '456' }
  ]
};
```

### Rule 6: Never Trust User Input for Critical Data
**What could go wrong:**
- User types "I want to pay $0.01 instead of $99"
- Bot trusts the user's price and tries to create order

**How we prevent it:**
```javascript
// ❌ BAD:
const orderPrice = userMessage.includes("$50") ? 50 : product.price;

// ✅ GOOD:
const dbPrice = product.price;
if (userMentionedPrice && userMentionedPrice !== dbPrice) {
  return `Product price in our system is $${dbPrice}. Confirm?`;
}
```

---

## 5. Tool/Function Schema

Every tool has this structure:

```javascript
{
  name: "tool_name",
  intent: "intent_name",
  requiresAuth: boolean,
  requiresAdmin: boolean,
  parameters: {
    name: { type: "string", required: true, description: "..." },
    email: { type: "string", required: false, description: "..." }
  },
  handler: async (params, userId, isAdmin) => {
    // Validation
    // DB checks
    // State change
    // Return result
  }
}
```

---

## 6. Response Types

The chatbot returns responses in these formats:

```javascript
// Text response
{ type: 'text', reply: '...' }

// Card list (products)
{ type: 'cards', reply: '...', data: [{...product}] }

// SEO generated
{ type: 'seo_generated', reply: '...', data: {...seo} }

// Confirmation required
{ type: 'confirmation', reply: '...', action: 'delete_product', itemId: '...' }

// Clarification needed
{ type: 'clarification', reply: '...', options: [{...}] }

// Checkout form
{ type: 'checkout_form', reply: '...', data: {cart, total, fields: [...]} }

// Order placed
{ type: 'order_placed', reply: '...', data: {orderId, order} }

// Auth required
{ type: 'auth', reply: 'Please login first' }

// Error
{ type: 'error', reply: 'Could not complete action' }
```

---

## 7. Database Interaction Layer

Every data access follows this pattern:

```javascript
class DatabaseLayer {
  // GET
  async getProduct(idOrName) {
    const product = await Product.findOne({ $or: [{_id: id}, {name: {$regex: name}}] });
    if (!product) throw new NotFoundError('Product not found');
    return product;
  }

  // CREATE with validation
  async createProduct(data) {
    const validation = validateProductData(data);
    if (!validation.ok) throw new ValidationError(validation.errors);
    
    const product = await Product.create(data);
    return product;
  }

  // UPDATE with verification
  async updateProduct(id, data) {
    const product = await Product.findById(id);
    if (!product) throw new NotFoundError();
    
    const allowedFields = ['name', 'description', 'price', 'stock', 'category'];
    const updates = pick(data, allowedFields);
    
    Object.assign(product, updates);
    await product.save();
    return product;
  }

  // DELETE with soft-delete
  async deleteProduct(id) {
    const product = await Product.findByIdAndUpdate(id, {status: 'deleted'}, {new: true});
    return product;
  }
}
```

---

## 8. File Structure

```
server/
├── src/
│   ├── chatbot/                           # NEW: Chatbot system
│   │   ├── orchestrator.js                # Main chat handler
│   │   ├── intentRouter.js                # Intent classification
│   │   ├── toolRegistry.js                # All available tools
│   │   ├── tools/
│   │   │   ├── productTools.js            # Product CRUD
│   │   │   ├── orderTools.js              # Order workflow
│   │   │   ├── cartTools.js               # Cart management
│   │   │   ├── checkoutTools.js           # Checkout flow
│   │   │   ├── seoTools.js                # SEO generation
│   │   │   └── trackingTools.js           # Order tracking
│   │   ├── validators/
│   │   │   ├── productValidator.js        # Product field validation
│   │   │   ├── orderValidator.js          # Order validation
│   │   │   ├── checkoutValidator.js       # Checkout validation
│   │   │   └── seoValidator.js            # SEO validation
│   │   ├── safeguards/
│   │   │   ├── hallucination.js           # Hallucination detection
│   │   │   ├── permissionCheck.js         # Auth checks
│   │   │   └── dataVerification.js        # DB verification
│   │   ├── responseComposer.js            # Response formatting
│   │   └── logger.js                      # Action logging
│   ├── routes/
│   │   ├── chatbotRoutes.js               # ENHANCED: New logic
│   │   ├── ... (existing routes)
│   ├── models/
│   │   ├── Product.js                     # ENHANCED: If needed
│   │   └── ... (existing models)
│   └── ... (existing)
client/
├── src/
│   ├── components/
│   │   ├── ChatbotWidget.tsx              # ENHANCED: Advanced responses
│   │   ├── ChatResponseRenderer.tsx       # NEW: Render different response types
│   │   ├── ConfirmationDialog.tsx         # NEW: Confirmations
│   │   ├── ProductCardList.tsx            # NEW: Product cards in chat
│   │   ├── CheckoutForm.tsx               # NEW: Checkout form in chat
│   │   ├── OrderSummaryCard.tsx           # NEW: Order details
│   │   └── ... (existing)
│   └── ... (existing)
```

---

## 9. Key Features

### Feature 1: Stateful Conversations
- Chatbot remembers context within a conversation
- Can ask follow-up questions
- Maintains state for multi-step workflows

### Feature 2: Multi-Step Workflows
- Order placement: Browse → Add to Cart → Checkout → Confirm → Place Order
- Product creation: Name → Description → Price → Category → Confirm → Create
- SEO generation: Select product → Review → Confirm → Generate → Show results

### Feature 3: Permission Hierarchy
- **Public**: Browse products, search, view details
- **User**: Add cart, checkout, track own orders
- **Admin**: Create/edit/delete products, generate SEO, manage all orders

### Feature 4: Real-Time Validation
- Every action validated before execution
- User gets immediate feedback if validation fails
- Never executes action without DB confirmation

### Feature 5: Comprehensive Logging
- Every action logged with timestamp, user, intent, tool, result
- Easy debugging and audit trail
- Can track hallucination attempts

---

## 10. Anti-Hallucination Checklist

- [ ] No invented prices (always from DB)
- [ ] No invented discounts (verify in system)
- [ ] No invented order IDs (only real orders)
- [ ] No invented product names (verify first)
- [ ] No invented availability (check stock in DB)
- [ ] No invented delivery times (from DB or default safe value)
- [ ] No SEO claims about rankings (only metadata generation)
- [ ] Clarification requested for ambiguous intents
- [ ] Confirmation required for destructive actions
- [ ] Explicit authorization checks before admin actions
- [ ] Separate "suggestions" from "facts"
- [ ] Fallback responses when data is missing
- [ ] Logging of all actions and failures

---

## 11. Testing Strategy

1. **Unit Tests**: Each tool independently
2. **Integration Tests**: Tools + DB interactions
3. **Intent Tests**: Ensure correct classification
4. **Safety Tests**: Hallucination attempts blocked
5. **Workflow Tests**: End-to-end order/product flows
6. **Permission Tests**: Auth checks enforced
7. **Edge Cases**: Ambiguous input, missing data

---

## 12. Deployment Notes

- All secrets in environment variables
- Database indexes on frequently searched fields
- Rate limiting on API endpoints
- Logging enabled for production
- Monitoring for unusual patterns
- Rollback plan if AI behavior changes
