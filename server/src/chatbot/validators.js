/**
 * Validation layer for chatbot tools
 * Ensures all inputs are valid before DB operations
 */

const PRODUCT_FIELDS = ['name', 'description', 'price', 'stock', 'category', 'brand', 'imageUrl'];
const PRICE_LIMITS = { min: 0.01, max: 999999 };
const STOCK_LIMITS = { min: 0, max: 1000000 };

export const validators = {
  /**
   * Validate product creation/update data
   */
  validateProductData: (data, isCreate = false) => {
    const errors = [];

    if (isCreate || data.name !== undefined) {
      if (!data.name || typeof data.name !== 'string') {
        errors.push('Product name is required and must be a string');
      } else if (data.name.length < 3 || data.name.length > 100) {
        errors.push('Product name must be 3-100 characters');
      }
    }

    if (isCreate || data.description !== undefined) {
      if (!data.description || typeof data.description !== 'string') {
        errors.push('Product description is required and must be a string');
      } else if (data.description.length < 10 || data.description.length > 5000) {
        errors.push('Product description must be 10-5000 characters');
      }
    }

    if (isCreate || data.price !== undefined) {
      if (typeof data.price !== 'number') {
        errors.push('Product price must be a number');
      } else if (data.price < PRICE_LIMITS.min || data.price > PRICE_LIMITS.max) {
        errors.push(`Product price must be between $${PRICE_LIMITS.min} and $${PRICE_LIMITS.max}`);
      }
    }

    if (isCreate || data.stock !== undefined) {
      if (typeof data.stock !== 'number' || !Number.isInteger(data.stock)) {
        errors.push('Product stock must be an integer');
      } else if (data.stock < STOCK_LIMITS.min || data.stock > STOCK_LIMITS.max) {
        errors.push(`Product stock must be between ${STOCK_LIMITS.min} and ${STOCK_LIMITS.max}`);
      }
    }

    if (data.category !== undefined && data.category) {
      if (typeof data.category !== 'string' || data.category.length > 50) {
        errors.push('Product category must be a string under 50 characters');
      }
    }

    return { valid: errors.length === 0, errors };
  },

  /**
   * Validate cart operations
   */
  validateCartItem: (productPrice, quantity) => {
    const errors = [];

    if (typeof quantity !== 'number' || !Number.isInteger(quantity)) {
      errors.push('Quantity must be an integer');
    } else if (quantity < 1) {
      errors.push('Quantity must be at least 1');
    } else if (quantity > 100) {
      errors.push('Quantity cannot exceed 100');
    }

    if (typeof productPrice !== 'number' || productPrice <= 0) {
      errors.push('Invalid product price');
    }

    return { valid: errors.length === 0, errors };
  },

  /**
   * Validate checkout data
   */
  validateCheckout: (data) => {
    const errors = [];

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!data.email || !emailRegex.test(data.email)) {
      errors.push('Valid email address is required');
    }

    // Phone validation (basic)
    const phoneRegex = /^\+?[\d\s\-()]{10,}$/;
    if (!data.phone || !phoneRegex.test(data.phone)) {
      errors.push('Valid phone number is required');
    }

    // Address validation
    if (!data.address || data.address.trim().length < 5) {
      errors.push('Full address is required (at least 5 characters)');
    }

    if (!data.city || data.city.trim().length < 2) {
      errors.push('City is required');
    }

    if (!data.postalCode || data.postalCode.trim().length < 3) {
      errors.push('Postal code is required');
    }

    return { valid: errors.length === 0, errors };
  },

  /**
   * Validate SEO field updates
   */
  validateSeoField: (field, value) => {
    const errors = [];

    const validFields = [
      'pageTitle',
      'metaDescription',
      'metaKeywords',
      'canonicalUrl',
      'robotsTag',
      'seoSlug',
      'openGraphTags.title',
      'openGraphTags.description',
      'openGraphTags.image',
      'twitterCardTags.title',
      'twitterCardTags.description',
      'twitterCardTags.image'
    ];

    if (!validFields.includes(field)) {
      errors.push(`Invalid SEO field: ${field}`);
    }

    if (!value || (typeof value === 'string' && value.trim().length === 0)) {
      errors.push('SEO field value cannot be empty');
    }

    if (field === 'pageTitle' && value.length > 60) {
      errors.push('Page title should be under 60 characters for optimal display');
    }

    if (field === 'metaDescription' && value.length > 160) {
      errors.push('Meta description should be under 160 characters');
    }

    return { valid: errors.length === 0, errors };
  },

  /**
   * Validate SEO generation
   */
  validateSeoGeneration: (product) => {
    const errors = [];

    if (!product) {
      errors.push('Product not found');
    } else {
      if (!product.name) errors.push('Product must have a name');
      if (!product.description) errors.push('Product must have a description');
      if (!product.price) errors.push('Product must have a price');
    }

    return { valid: errors.length === 0, errors };
  },

  /**
   * Validate search query
   */
  validateSearchQuery: (query) => {
    if (!query || typeof query !== 'string') {
      return { valid: false, errors: ['Search query is required'] };
    }

    // Prevent extremely long queries
    if (query.length > 200) {
      return { valid: false, errors: ['Search query is too long'] };
    }

    // Check for SQL injection attempts
    const sqlKeywords = ['SELECT', 'DROP', 'DELETE', 'UPDATE', 'INSERT', 'UNION', '--', ';'];
    const upperQuery = query.toUpperCase();
    if (sqlKeywords.some(keyword => upperQuery.includes(keyword))) {
      return { valid: false, errors: ['Invalid search query'] };
    }

    return { valid: true, errors: [] };
  },

  /**
   * Validate quantity for stock
   */
  validateQuantityAgainstStock: (requestedQuantity, availableStock) => {
    if (requestedQuantity > availableStock) {
      return {
        valid: false,
        error: `Only ${availableStock} items available`
      };
    }
    return { valid: true };
  },

  /**
   * Validate discount code
   */
  validateDiscountCode: (code) => {
    if (!code || typeof code !== 'string') {
      return { valid: false, error: 'Discount code must be a string' };
    }

    if (code.length < 3 || code.length > 20) {
      return { valid: false, error: 'Discount code must be 3-20 characters' };
    }

    // Only alphanumeric
    if (!/^[a-zA-Z0-9]+$/.test(code)) {
      return { valid: false, error: 'Discount code must be alphanumeric' };
    }

    return { valid: true };
  }
};
