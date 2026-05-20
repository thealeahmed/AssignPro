/**
 * Tool Registry
 * Central registry of all available tools/functions the chatbot can use
 * Each tool is strongly typed and validated
 */

import { Product } from "../models/Product.js";
import { Order } from "../models/Order.js";
import { User } from "../models/User.js";
import { validators } from "./validators.js";
import { safeguards } from "./safeguards.js";

export const toolRegistry = {
  /**
   * PRODUCT TOOLS
   */

  // Browse all products
  browse_products: {
    name: "browse_products",
    intent: "browse_products",
    requiresAuth: false,
    requiresAdmin: false,
    description: "Browse all available products/services",
    handler: async (params, user, isAdmin, logger) => {
      try {
        const products = await Product.find({ status: { $ne: 'deleted' } })
          .limit(20)
          .sort({ createdAt: -1 });
        
        logger?.log('browse_products', 'success', { count: products.length });
        
        return {
          success: true,
          type: 'cards',
          reply: `Found ${products.length} services available.`,
          data: products
        };
      } catch (err) {
        logger?.log('browse_products', 'error', { error: err.message });
        return { success: false, error: 'Failed to browse products' };
      }
    }
  },

  // Search products
  search_products: {
    name: "search_products",
    intent: "search_products",
    requiresAuth: false,
    requiresAdmin: false,
    description: "Search products by query, category, or price range",
    parameters: {
      query: { type: 'string', required: true },
      category: { type: 'string', required: false },
      minPrice: { type: 'number', required: false },
      maxPrice: { type: 'number', required: false }
    },
    handler: async (params, user, isAdmin, logger) => {
      const validation = validators.validateSearchQuery(params.query);
      if (!validation.valid) {
        return { success: false, error: validation.errors[0] };
      }

      try {
        const where = {
          status: { $ne: 'deleted' },
          $or: [
            { name: { $regex: params.query, $options: 'i' } },
            { description: { $regex: params.query, $options: 'i' } }
          ]
        };

        if (params.category) {
          where.category = { $regex: params.category, $options: 'i' };
        }

        if (params.minPrice !== undefined || params.maxPrice !== undefined) {
          where.price = {};
          if (params.minPrice !== undefined) where.price.$gte = params.minPrice;
          if (params.maxPrice !== undefined) where.price.$lte = params.maxPrice;
        }

        const products = await Product.find(where).limit(20);
        
        logger?.log('search_products', 'success', { query: params.query, found: products.length });

        return {
          success: true,
          type: 'cards',
          reply: `Found ${products.length} services matching "${params.query}".`,
          data: products
        };
      } catch (err) {
        logger?.log('search_products', 'error', { error: err.message });
        return { success: false, error: 'Search failed' };
      }
    }
  },

  // View product details
  view_product_details: {
    name: "view_product_details",
    intent: "view_product_details",
    requiresAuth: false,
    requiresAdmin: false,
    description: "Get detailed information about a specific product",
    parameters: {
      productId: { type: 'string', required: false },
      productName: { type: 'string', required: false }
    },
    handler: async (params, user, isAdmin, logger) => {
      const verification = await safeguards.verifyProduct(params.productId || params.productName);
      if (!verification.verified) {
        return { success: false, error: verification.error };
      }

      const product = verification.product;
      logger?.log('view_product_details', 'success', { productId: product._id });

      return {
        success: true,
        type: 'product_detail',
        reply: `Here's the details for ${product.name}:`,
        data: product
      };
    }
  },

  // Create product (admin)
  create_product: {
    name: "create_product",
    intent: "create_product",
    requiresAuth: true,
    requiresAdmin: true,
    description: "Create a new product/service",
    parameters: {
      name: { type: 'string', required: true },
      description: { type: 'string', required: true },
      price: { type: 'number', required: true },
      stock: { type: 'number', required: true },
      category: { type: 'string', required: false },
      brand: { type: 'string', required: false }
    },
    handler: async (params, user, isAdmin, logger) => {
      // Permission check
      const permCheck = safeguards.verifyPermission(user, 'ADMIN');
      if (!permCheck.permitted) {
        logger?.log('create_product', 'denied', { reason: 'not_admin' });
        return { success: false, error: permCheck.error };
      }

      // Validation
      const validation = validators.validateProductData(params, true);
      if (!validation.valid) {
        logger?.log('create_product', 'validation_failed', { errors: validation.errors });
        return { 
          success: false, 
          type: 'validation_error',
          errors: validation.errors 
        };
      }

      try {
        const product = await Product.create(params);
        logger?.log('create_product', 'success', { productId: product._id });

        return {
          success: true,
          type: 'product_created',
          reply: `✅ Product "${product.name}" created successfully!`,
          data: product
        };
      } catch (err) {
        logger?.log('create_product', 'error', { error: err.message });
        return { success: false, error: 'Failed to create product' };
      }
    }
  },

  // Update product (admin)
  update_product: {
    name: "update_product",
    intent: "update_product",
    requiresAuth: true,
    requiresAdmin: true,
    description: "Update an existing product",
    parameters: {
      productId: { type: 'string', required: false },
      productName: { type: 'string', required: false },
      field: { type: 'string', required: true },
      value: { type: 'any', required: true }
    },
    handler: async (params, user, isAdmin, logger) => {
      const permCheck = safeguards.verifyPermission(user, 'ADMIN');
      if (!permCheck.permitted) {
        return { success: false, error: permCheck.error };
      }

      const verification = await safeguards.verifyProduct(params.productId || params.productName);
      if (!verification.verified) {
        return { success: false, error: verification.error };
      }

      const product = verification.product;
      const allowedFields = ['name', 'description', 'price', 'stock', 'category', 'brand'];

      if (!allowedFields.includes(params.field)) {
        return { success: false, error: `Cannot update field: ${params.field}` };
      }

      // Validate the new value
      const dataToValidate = { [params.field]: params.value };
      const validation = validators.validateProductData(dataToValidate, false);
      if (!validation.valid) {
        return { 
          success: false,
          type: 'validation_error',
          errors: validation.errors 
        };
      }

      try {
        product[params.field] = params.value;
        await product.save();
        
        logger?.log('update_product', 'success', { productId: product._id, field: params.field });

        return {
          success: true,
          type: 'product_updated',
          reply: `✅ Updated ${params.field} for "${product.name}"`,
          data: product
        };
      } catch (err) {
        logger?.log('update_product', 'error', { error: err.message });
        return { success: false, error: 'Failed to update product' };
      }
    }
  },

  // Delete product (admin) - requires confirmation
  delete_product: {
    name: "delete_product",
    intent: "delete_product",
    requiresAuth: true,
    requiresAdmin: true,
    description: "Delete a product (requires confirmation)",
    parameters: {
      productId: { type: 'string', required: false },
      productName: { type: 'string', required: false },
      confirmed: { type: 'boolean', required: false }
    },
    handler: async (params, user, isAdmin, logger) => {
      const permCheck = safeguards.verifyPermission(user, 'ADMIN');
      if (!permCheck.permitted) {
        return { success: false, error: permCheck.error };
      }

      const verification = await safeguards.verifyProduct(params.productId || params.productName);
      if (!verification.verified) {
        return { success: false, error: verification.error };
      }

      const product = verification.product;

      // Request confirmation
      if (!params.confirmed) {
        return {
          success: true,
          type: 'confirmation',
          reply: `⚠️  Delete "${product.name}" ($${product.price})? Type "confirm delete" to proceed.`,
          action: 'delete_product',
          itemId: product._id
        };
      }

      try {
        product.status = 'deleted';
        await product.save();
        
        logger?.log('delete_product', 'success', { productId: product._id });

        return {
          success: true,
          type: 'product_deleted',
          reply: `✅ Product "${product.name}" has been deleted.`
        };
      } catch (err) {
        logger?.log('delete_product', 'error', { error: err.message });
        return { success: false, error: 'Failed to delete product' };
      }
    }
  },

  /**
   * CART TOOLS
   */

  // View cart
  view_cart: {
    name: "view_cart",
    intent: "view_cart",
    requiresAuth: true,
    requiresAdmin: false,
    description: "View user's shopping cart",
    handler: async (params, user, isAdmin, logger) => {
      try {
        const userData = await User.findById(user._id).populate('cart.product');
        
        if (!userData || !userData.cart || userData.cart.length === 0) {
          return {
            success: true,
            type: 'text',
            reply: 'Your cart is empty. Would you like to browse our services?'
          };
        }

        let total = 0;
        const items = userData.cart.map(item => {
          const subtotal = item.product.price * item.quantity;
          total += subtotal;
          return {
            product: item.product,
            quantity: item.quantity,
            subtotal
          };
        });

        logger?.log('view_cart', 'success', { itemCount: items.length });

        return {
          success: true,
          type: 'cart_view',
          reply: `Your cart has ${items.length} item(s). Total: $${total.toFixed(2)}`,
          data: { items, total }
        };
      } catch (err) {
        logger?.log('view_cart', 'error', { error: err.message });
        return { success: false, error: 'Failed to view cart' };
      }
    }
  },

  // Add to cart
  add_to_cart: {
    name: "add_to_cart",
    intent: "add_to_cart",
    requiresAuth: true,
    requiresAdmin: false,
    description: "Add a product to cart",
    parameters: {
      productId: { type: 'string', required: false },
      productName: { type: 'string', required: false },
      quantity: { type: 'number', required: false }
    },
    handler: async (params, user, isAdmin, logger) => {
      const verification = await safeguards.verifyProduct(params.productId || params.productName);
      if (!verification.verified) {
        return { success: false, error: verification.error };
      }

      const product = verification.product;
      const quantity = params.quantity || 1;

      // Validate quantity against stock
      const stockCheck = await safeguards.verifyStock(product._id, quantity);
      if (!stockCheck.stockOk) {
        return { 
          success: false, 
          type: 'stock_error',
          error: stockCheck.message 
        };
      }

      // Validate cart item
      const validation = validators.validateCartItem(product.price, quantity);
      if (!validation.valid) {
        return { 
          success: false,
          type: 'validation_error',
          errors: validation.errors 
        };
      }

      try {
        const userData = await User.findById(user._id);
        const existing = userData.cart.find(item => String(item.product) === String(product._id));

        if (existing) {
          existing.quantity += quantity;
        } else {
          userData.cart.push({ product: product._id, quantity });
        }

        await userData.save();
        
        logger?.log('add_to_cart', 'success', { productId: product._id, quantity });

        return {
          success: true,
          type: 'cart_updated',
          reply: `✅ Added ${quantity}x "${product.name}" to cart ($${(product.price * quantity).toFixed(2)})`,
          data: { product, quantity }
        };
      } catch (err) {
        logger?.log('add_to_cart', 'error', { error: err.message });
        return { success: false, error: 'Failed to add to cart' };
      }
    }
  },

  // Update cart quantity
  update_cart: {
    name: "update_cart",
    intent: "update_cart",
    requiresAuth: true,
    requiresAdmin: false,
    description: "Update quantity of item in cart",
    parameters: {
      productId: { type: 'string', required: true },
      quantity: { type: 'number', required: true }
    },
    handler: async (params, user, isAdmin, logger) => {
      const verification = await safeguards.verifyProduct(params.productId);
      if (!verification.verified) {
        return { success: false, error: verification.error };
      }

      const product = verification.product;

      if (params.quantity < 1) {
        return { success: false, error: 'Quantity must be at least 1' };
      }

      try {
        const userData = await User.findById(user._id);
        const cartItem = userData.cart.find(item => String(item.product) === String(product._id));

        if (!cartItem) {
          return { success: false, error: 'Product not in cart' };
        }

        cartItem.quantity = params.quantity;
        await userData.save();

        logger?.log('update_cart', 'success', { productId: product._id });

        return {
          success: true,
          type: 'cart_updated',
          reply: `✅ Updated quantity to ${params.quantity}x "${product.name}"`,
          data: cartItem
        };
      } catch (err) {
        logger?.log('update_cart', 'error', { error: err.message });
        return { success: false, error: 'Failed to update cart' };
      }
    }
  },

  /**
   * ORDER & CHECKOUT TOOLS (continued in next file due to length)
   */

  /**
   * TRACKING TOOL
   */

  track_order: {
    name: "track_order",
    intent: "track_order",
    requiresAuth: true,
    requiresAdmin: false,
    description: "Track an order by ID",
    parameters: {
      orderId: { type: 'string', required: true }
    },
    handler: async (params, user, isAdmin, logger) => {
      const verification = await safeguards.verifyOrder(params.orderId, user._id, isAdmin);
      if (!verification.verified) {
        return { success: false, error: verification.error };
      }

      const order = verification.order;
      logger?.log('track_order', 'success', { orderId: order._id });

      return {
        success: true,
        type: 'order_tracking',
        reply: `Order #${order._id} status: ${order.status}`,
        data: {
          orderId: order._id,
          status: order.status,
          paymentStatus: order.paymentStatus,
          items: order.items,
          total: order.totalAmount,
          trackingHistory: order.trackingHistory
        }
      };
    }
  }
};

export default toolRegistry;
