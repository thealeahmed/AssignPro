/**
 * Safeguards against hallucination and data inconsistency
 * Every state-changing operation goes through these checks
 */

import { Product } from "../models/Product.js";
import { Order } from "../models/Order.js";
import { User } from "../models/User.js";

export const safeguards = {
  /**
   * Verify product exists and hasn't changed
   */
  verifyProduct: async (productIdOrName) => {
    try {
      let product;
      
      if (productIdOrName.match(/^[0-9a-f]{24}$/i)) {
        // Looks like MongoDB ObjectId
        product = await Product.findById(productIdOrName);
      } else {
        // Search by name
        product = await Product.findOne({ 
          name: { $regex: productIdOrName, $options: 'i' } 
        });
      }

      return product ? { verified: true, product } : { verified: false, error: 'Product not found' };
    } catch (err) {
      return { verified: false, error: 'Error verifying product: ' + err.message };
    }
  },

  /**
   * Verify order exists and belongs to user
   */
  verifyOrder: async (orderId, userId, isAdmin = false) => {
    try {
      const order = await Order.findById(orderId);
      
      if (!order) {
        return { verified: false, error: 'Order not found' };
      }

      // Check ownership (unless admin)
      if (!isAdmin && String(order.user) !== String(userId)) {
        return { verified: false, error: 'You do not have permission to view this order' };
      }

      return { verified: true, order };
    } catch (err) {
      return { verified: false, error: 'Error verifying order: ' + err.message };
    }
  },

  /**
   * Verify price matches database
   * Prevents user from lying about product price
   */
  verifyPrice: (userClaimedPrice, databasePrice, tolerance = 0.01) => {
    if (userClaimedPrice === undefined || userClaimedPrice === null) {
      return { verified: true, priceOk: true }; // User didn't claim a price
    }

    const difference = Math.abs(userClaimedPrice - databasePrice);
    
    if (difference > tolerance) {
      return {
        verified: true,
        priceOk: false,
        message: `You mentioned $${userClaimedPrice}, but the actual price is $${databasePrice.toFixed(2)}. Confirm?`,
        actualPrice: databasePrice
      };
    }

    return { verified: true, priceOk: true, actualPrice: databasePrice };
  },

  /**
   * Verify stock availability
   */
  verifyStock: async (productId, requestedQuantity) => {
    try {
      const product = await Product.findById(productId);
      
      if (!product) {
        return { verified: false, error: 'Product not found' };
      }

      if (product.stock < requestedQuantity) {
        return {
          verified: true,
          stockOk: false,
          available: product.stock,
          requested: requestedQuantity,
          message: `Only ${product.stock} units available`
        };
      }

      return { verified: true, stockOk: true, available: product.stock };
    } catch (err) {
      return { verified: false, error: 'Error verifying stock: ' + err.message };
    }
  },

  /**
   * Verify permission level
   */
  verifyPermission: (user, requiredRole = 'USER') => {
    const roles = ['USER', 'ADMIN'];
    const roleHierarchy = { USER: 0, ADMIN: 1 };

    if (!user) {
      return { permitted: false, error: 'Authentication required' };
    }

    const userLevel = roleHierarchy[user.role] || 0;
    const requiredLevel = roleHierarchy[requiredRole] || 0;

    if (userLevel < requiredLevel) {
      return { permitted: false, error: `${requiredRole} access required` };
    }

    return { permitted: true };
  },

  /**
   * Verify no data loss in updates
   * Compares old and new state, warns if critical fields would change unexpectedly
   */
  verifyNoDataLoss: (oldData, newData, criticalFields = []) => {
    const warnings = [];

    for (const field of criticalFields) {
      if (oldData[field] !== undefined && newData[field] === undefined) {
        warnings.push(`Field "${field}" will be lost in this update`);
      }
    }

    return { warnings, safeToUpdate: warnings.length === 0 };
  },

  /**
   * Verify order total matches cart
   * Prevents bot from making up order totals
   */
  verifyOrderTotal: async (userId, expectedTotal) => {
    try {
      const user = await User.findById(userId);
      if (!user || !user.cart || user.cart.length === 0) {
        return { verified: false, error: 'Cart is empty' };
      }

      let actualTotal = 0;
      for (const item of user.cart) {
        const product = await Product.findById(item.product);
        if (!product) {
          return { verified: false, error: `Product not found: ${item.product}` };
        }
        actualTotal += product.price * item.quantity;
      }

      const difference = Math.abs(expectedTotal - actualTotal);
      if (difference > 0.01) {
        return {
          verified: true,
          totalMatches: false,
          expected: expectedTotal,
          actual: actualTotal,
          message: `Cart total doesn't match. Expected: $${expectedTotal}, Actual: $${actualTotal.toFixed(2)}`
        };
      }

      return { verified: true, totalMatches: true, total: actualTotal };
    } catch (err) {
      return { verified: false, error: 'Error verifying total: ' + err.message };
    }
  },

  /**
   * Detect hallucination attempt
   * Flags suspicious patterns like:
   * - Made-up order IDs
   * - Invented prices
   * - Non-existent discounts
   */
  detectHallucination: async (intent, data) => {
    const flags = [];

    // Check for invented order IDs
    if (intent === 'track_order' && data.orderId) {
      try {
        const order = await Order.findById(data.orderId);
        if (!order) {
          flags.push({
            type: 'invented_order_id',
            severity: 'high',
            message: 'Order ID does not exist in database'
          });
        }
      } catch (err) {
        flags.push({
          type: 'invalid_order_format',
          severity: 'medium',
          message: 'Invalid order ID format'
        });
      }
    }

    // Check for suspicious pricing
    if (intent === 'add_to_cart' || intent === 'order_creation') {
      if (data.priceOffered !== undefined) {
        try {
          const product = await Product.findById(data.productId || data.productName);
          if (product && product.price !== data.priceOffered) {
            flags.push({
              type: 'price_mismatch',
              severity: 'high',
              message: `Bot offered $${data.priceOffered} but DB price is $${product.price}`
            });
          }
        } catch {}
      }
    }

    return { hasHallucinations: flags.length > 0, flags };
  },

  /**
   * Check for ambiguous intent
   * Returns true if more clarification is needed
   */
  isAmbiguous: (userMessage, extractedIntent) => {
    const message = userMessage.toLowerCase();
    
    // Multiple possible interpretations
    const patterns = [
      { regex: /update.*product/, keywords: ['update'] },
      { regex: /delete.*order/, keywords: ['delete'] },
      { regex: /show.*orders|my.*orders/, keywords: ['orders'] }
    ];

    let matchCount = 0;
    for (const pattern of patterns) {
      if (pattern.regex.test(message)) {
        matchCount++;
      }
    }

    return matchCount > 1 || !extractedIntent;
  }
};
