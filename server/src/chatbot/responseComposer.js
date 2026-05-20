/**
 * Response Composer
 * Formats different response types for the frontend
 * Handles all response rendering logic
 */

export const responseComposer = {
  /**
   * Compose success response
   */
  success: (type, reply, data = null) => {
    return {
      type,
      reply,
      data,
      success: true,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose error response
   */
  error: (error, type = 'error') => {
    return {
      type,
      reply: `⚠️ ${error}`,
      success: false,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose validation error with multiple errors
   */
  validationError: (errors) => {
    const errorList = Array.isArray(errors) 
      ? errors.map(e => `• ${e}`).join('\n')
      : `• ${errors}`;

    return {
      type: 'validation_error',
      reply: `❌ Validation failed:\n${errorList}`,
      errors,
      success: false,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose product cards
   */
  products: (reply, products) => {
    return {
      type: 'cards',
      reply,
      data: products,
      success: true,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose cart view
   */
  cart: (items, total) => {
    return {
      type: 'cart_view',
      reply: `Your cart has ${items.length} item(s). Total: $${total.toFixed(2)}`,
      data: { items, total },
      success: true,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose checkout form
   */
  checkoutForm: (cartData, total) => {
    return {
      type: 'checkout_form',
      reply: `Ready to checkout! Your cart total is $${total.toFixed(2)}. Please provide your details:`,
      data: {
        ...cartData,
        total,
        formFields: [
          { name: 'email', label: 'Email', type: 'email', required: true, placeholder: 'you@example.com' },
          { name: 'phone', label: 'Phone', type: 'tel', required: true, placeholder: '+1 (555) 123-4567' },
          { name: 'address', label: 'Full Address', type: 'text', required: true, placeholder: '123 Main St' },
          { name: 'city', label: 'City', type: 'text', required: true, placeholder: 'New York' },
          { name: 'postalCode', label: 'Postal Code', type: 'text', required: true, placeholder: '10001' },
          { name: 'paymentMethod', label: 'Payment Method', type: 'select', required: true, 
            options: ['Credit Card', 'Debit Card', 'PayPal', 'Bank Transfer'] }
        ]
      },
      success: true,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose order confirmation
   */
  orderPlaced: (orderId, total, items) => {
    return {
      type: 'order_placed',
      reply: `✅ Order placed successfully!\n\nOrder ID: #${orderId}\nTotal: $${total.toFixed(2)}\n\nYou'll receive a confirmation email shortly. You can track your order anytime by asking "track my order".`,
      data: { orderId, total, itemCount: items.length },
      success: true,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose order tracking
   */
  orderTracking: (order) => {
    const statusEmoji = {
      'PENDING': '⏳',
      'PROCESSING': '⚙️',
      'SHIPPED': '📦',
      'COMPLETED': '✅',
      'CANCELLED': '❌'
    };

    const emoji = statusEmoji[order.status] || '❓';
    const timeline = order.trackingHistory
      .slice()
      .reverse()
      .map(entry => `${entry.at ? new Date(entry.at).toLocaleDateString() : ''} - ${entry.status}${entry.note ? ': ' + entry.note : ''}`)
      .join('\n');

    return {
      type: 'order_tracking',
      reply: `${emoji} Order #${order._id}\n\nStatus: ${order.status}\nPayment: ${order.paymentStatus}\nTotal: $${order.totalAmount.toFixed(2)}\n\nTracking History:\n${timeline}`,
      data: order,
      success: true,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose SEO generated response
   */
  seoGenerated: (productName, seo) => {
    return {
      type: 'seo_generated',
      reply: `✅ SEO metadata auto-generated for "${productName}" (Draft):\n\n📄 Title: ${seo.pageTitle}\n📝 Description: ${seo.metaDescription}\n🏷️  Keywords: ${seo.metaKeywords}\n🌐 Slug: /${seo.seoSlug}`,
      data: { productName, seo, note: 'Review and customize before publishing' },
      success: true,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose confirmation request
   */
  confirmation: (message, action, itemId = null) => {
    return {
      type: 'confirmation',
      reply: message,
      action,
      itemId,
      success: false, // Waiting for confirmation
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose clarification request
   */
  clarification: (message, options) => {
    return {
      type: 'clarification',
      reply: message,
      options,
      success: false, // Waiting for input
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose auth required response
   */
  authRequired: (message = 'Please log in first to continue') => {
    return {
      type: 'auth',
      reply: `🔒 ${message}`,
      success: false,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose admin required response
   */
  adminRequired: () => {
    return {
      type: 'auth',
      reply: `🔐 Admin access required to perform this action.`,
      success: false,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose general text response
   */
  text: (reply) => {
    return {
      type: 'text',
      reply,
      success: true,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose help/suggestions response
   */
  help: () => {
    return {
      type: 'text',
      reply: `I can help you with:\n\n🛍️  **Shopping**\n• Browse services\n• Search for specific services\n• Add to cart\n• Checkout\n\n📦 **Orders**\n• Track your order\n• View order history\n\n💬 **Other**\n• Ask me about our services\n• Get recommendations\n\nWhat would you like to do?`,
      success: true,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose product detail response
   */
  productDetail: (product) => {
    return {
      type: 'product_detail',
      reply: `📦 **${product.name}**\n\n💰 Price: $${product.price.toFixed(2)}\n📝 ${product.description}\n⭐ Rating: ${product.rating || 'Not rated'}\n📊 Category: ${product.category || 'General'}\n✅ In Stock: ${product.stock} units`,
      data: product,
      success: true,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose ambiguous intent response
   */
  ambiguous: (userMessage, suggestions) => {
    const suggestionText = suggestions
      .map((s, i) => `${i + 1}. ${s}`)
      .join('\n');

    return {
      type: 'clarification',
      reply: `I'm not sure what you mean. Did you want to:\n\n${suggestionText}`,
      suggestions,
      success: false,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * Compose no context response
   */
  noContext: (reply = 'I didn\'t quite understand that. Could you rephrase?') => {
    return {
      type: 'text',
      reply: `${reply}\n\n💡 You can ask me to:\n• Search for services\n• Add to cart\n• Track orders\n• And more!\n\nType "help" for full list of commands.`,
      success: true,
      timestamp: new Date().toISOString()
    };
  }
};
