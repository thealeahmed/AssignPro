/**
 * additionalTools.js  –  UPGRADED
 *
 * Changes vs original:
 *
 * 1. checkout_init  → now returns type:'checkout_form' with full cart data
 *    so ChatResponseRenderer renders the in-chat form. No __CHECKOUT__ magic.
 *
 * 2. checkout_complete → unchanged logic, cleaner error messages
 *
 * 3. show_recommendations (NEW)
 *    Returns type:'recommendations' which ChatResponseRenderer renders
 *    with inline "Add to Cart" buttons on each card.
 *
 * 4. generate_seo / update_seo_field → unchanged
 */

import { Product } from "../models/Product.js";
import { Order } from "../models/Order.js";
import { User } from "../models/User.js";
import { validators } from "./validators.js";
import { safeguards } from "./safeguards.js";
import { generateSEOWithAI } from "./seoGenerator.js";

// ── Helpers ────────────────────────────────────────────────────────────────

const generateSeoSlug = (text) =>
  text.toLowerCase().trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

const generateSchemaMarkup = (product) => ({
  "@context": "https://schema.org",
  "@type": "Product",
  name: product.name,
  description: product.description,
  image: product.imageUrl,
  brand: { "@type": "Brand", name: product.brand || "AssignPro" },
  offers: {
    "@type": "Offer",
    price: product.price,
    priceCurrency: "USD",
    availability: product.stock > 0
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock",
  },
  aggregateRating: product.rating
    ? { "@type": "AggregateRating", ratingValue: product.rating, ratingCount: product.views }
    : undefined,
});

// ── Tools ──────────────────────────────────────────────────────────────────

export const additionalTools = {

  // ── RECOMMENDATIONS ──────────────────────────────────────────────────────

  show_recommendations: {
    name: "show_recommendations",
    intent: "show_recommendations",
    requiresAuth: false,
    requiresAdmin: false,
    description: "Show AI-curated product recommendations",
    handler: async (params, user, isAdmin, logger) => {
      try {
        // If user is logged in, try to find items in their category history
        let products = [];

        if (user) {
          // Pull user's past orders to find preferred categories
          const orders = await Order.find({ user: user._id })
            .populate("items.product", "category")
            .limit(5);

          const categories = new Set();
          orders.forEach(o => o.items?.forEach(i => {
            if (i.product?.category) categories.add(i.product.category);
          }));

          if (categories.size > 0) {
            products = await Product.find({
              status: { $ne: "deleted" },
              category: { $in: [...categories] },
            })
              .sort({ rating: -1 })
              .limit(6);
          }
        }

        // Fallback: top-rated products
        if (products.length < 3) {
          products = await Product.find({ status: { $ne: "deleted" } })
            .sort({ rating: -1, views: -1 })
            .limit(6);
        }

        logger?.log("show_recommendations", "success", { count: products.length });

        return {
          success: true,
          type: "recommendations",  // ← renderer shows Add-to-Cart buttons
          reply: user
            ? `⭐ Here are personalised picks based on your history:`
            : `⭐ Our top-rated services right now:`,
          data: products,
        };
      } catch (err) {
        logger?.log("show_recommendations", "error", { error: err.message });
        return { success: false, error: "Failed to load recommendations" };
      }
    },
  },

  // ── CHECKOUT INIT ─────────────────────────────────────────────────────────
  // Returns type:'checkout_form' so ChatResponseRenderer shows the in-chat form.
  // No __CHECKOUT__ magic strings. No client-side keyword checks.

  checkout_init: {
    name: "checkout_init",
    intent: "checkout_init",
    requiresAuth: true,
    requiresAdmin: false,
    description: "Start the in-chat checkout process",
    handler: async (params, user, isAdmin, logger) => {
      try {
        const userData = await User.findById(user._id).populate("cart.product");

        if (!userData?.cart || userData.cart.length === 0) {
          return {
            success: false,
            type: "text",
            reply: "🛒 Your cart is empty! Browse our products or ask for recommendations first.",
          };
        }

        let total = 0;
        const items = [];
        for (const cartItem of userData.cart) {
          if (!cartItem.product) continue;
          const subtotal = cartItem.product.price * cartItem.quantity;
          total += subtotal;
          items.push({
            product: cartItem.product,
            quantity: cartItem.quantity,
            subtotal,
          });
        }

        logger?.log("checkout_init", "success", { itemCount: items.length, total });

        return {
          success: true,
          type: "checkout_form",   // ← single source of truth
          reply: `Ready to checkout! 🛍️ Total: $${total.toFixed(2)}. Fill in your details below:`,
          data: {
            items,
            total,
            formFields: [
              { name: "email",         label: "Email",          type: "email",  placeholder: "you@example.com",    required: true },
              { name: "phone",         label: "Phone",          type: "tel",    placeholder: "+1 (555) 000-0000",  required: true },
              { name: "address",       label: "Full Address",   type: "text",   placeholder: "123 Main Street",    required: true },
              { name: "city",          label: "City",           type: "text",   placeholder: "New York",           required: true },
              { name: "postalCode",    label: "Postal Code",    type: "text",   placeholder: "10001",              required: true },
              {
                name: "paymentMethod",
                label: "Payment Method",
                type: "select",
                options: ["Credit Card", "Debit Card", "PayPal", "Bank Transfer"],
                required: true,
              },
            ],
          },
        };
      } catch (err) {
        logger?.log("checkout_init", "error", { error: err.message });
        return { success: false, error: "Failed to start checkout" };
      }
    },
  },

  // ── CHECKOUT COMPLETE ─────────────────────────────────────────────────────

  checkout_complete: {
    name: "checkout_complete",
    intent: "checkout_complete",
    requiresAuth: true,
    requiresAdmin: false,
    description: "Complete the order after form submission",
    parameters: {
      email:         { type: "string", required: true },
      phone:         { type: "string", required: true },
      address:       { type: "string", required: true },
      city:          { type: "string", required: true },
      postalCode:    { type: "string", required: true },
      paymentMethod: { type: "string", required: false },
    },
    handler: async (params, user, isAdmin, logger) => {
      // Validate required fields
      const validation = validators.validateCheckoutData
        ? validators.validateCheckoutData(params)
        : { valid: true };

      if (!validation.valid) {
        return {
          success: false,
          type: "validation_error",
          reply: "❌ Please fix the following:",
          errors: validation.errors,
        };
      }

      try {
        const userData = await User.findById(user._id).populate("cart.product");

        if (!userData?.cart || userData.cart.length === 0) {
          return { success: false, type: "text", reply: "🛒 Your cart is empty." };
        }

        let total = 0;
        const orderItems = [];
        for (const cartItem of userData.cart) {
          if (!cartItem.product) continue;
          const subtotal = cartItem.product.price * cartItem.quantity;
          total += subtotal;
          orderItems.push({ product: cartItem.product._id, quantity: cartItem.quantity, price: cartItem.product.price });
        }

        // Create order
        const order = await Order.create({
          user: user._id,
          items: orderItems,
          totalAmount: total,
          shippingAddress: {
            address: params.address,
            city: params.city,
            postalCode: params.postalCode,
          },
          contactInfo: { email: params.email, phone: params.phone },
          paymentMethod: params.paymentMethod || "Credit Card",
          status: "PENDING",
          paymentStatus: "PENDING",
          trackingHistory: [{ status: "PENDING", note: "Order placed via AI chatbot", at: new Date() }],
        });

        // Clear cart
        userData.cart = [];
        await userData.save();

        logger?.log("checkout_complete", "success", { orderId: order._id, total });

        return {
          success: true,
          type: "order_placed",
          reply: `🎉 Order placed successfully!\n\nOrder ID: #${order._id}\nTotal: $${total.toFixed(2)}\n\nYou'll receive a confirmation at ${params.email}. Track your order anytime by asking "track my order".`,
          data: { orderId: order._id, total, itemCount: orderItems.length },
        };
      } catch (err) {
        logger?.log("checkout_complete", "error", { error: err.message });
        return { success: false, error: "Failed to place order. Please try again." };
      }
    },
  },

  // ── GENERATE SEO (admin chatbot tool) ────────────────────────────────────

  generate_seo: {
    name: "generate_seo",
    intent: "generate_seo",
    requiresAuth: true,
    requiresAdmin: true,
    description: "Generate SEO metadata for a product or for all products",
    parameters: {
      productName: { type: "string", required: false },
      bulk: { type: "boolean", required: false },
    },
    handler: async (params, user, isAdmin, logger) => {
      const permCheck = safeguards.verifyPermission(user, "ADMIN");
      if (!permCheck.permitted) return { success: false, error: permCheck.error };

      // Bulk generation when requested explicitly or when productName looks like "all"
      const wantBulk = params.bulk || (typeof params.productName === "string" && /\b(all|all products|every product)\b/i.test(params.productName));

      if (wantBulk) {
        const products = await Product.find({ status: { $ne: "deleted" } });
        if (!products || products.length === 0) {
          return { success: true, type: "text", reply: "✅ No products found to generate SEO for." };
        }

        const updatedProducts = [];
        for (const product of products) {
          try {
            const aiSeo = await generateSEOWithAI({ productName: product.name, description: product.description, category: product.category, price: product.price });
            product.seo = aiSeo;
            
            // Sync legacy fields for UI compatibility
            product.seoTitle = aiSeo.pageTitle;
            product.seoDescription = aiSeo.metaDescription;
            product.metaKeywords = aiSeo.metaKeywords;
            
            product.markModified("seo");
            updatedProducts.push(product);
          } catch (err) {
            // fallback rule-based
            const slug = generateSeoSlug(product.name);
            const fallbackSeo = {
              pageTitle: `${product.name} | AssignPro – Fast & Reliable`,
              metaDescription: `Buy ${product.name} from AssignPro. ${product.description?.slice(0,80) || "High-quality service"}. Order now!`,
              metaKeywords: `${product.name}, ${product.category || "assignment help"}, buy ${product.name}`,
              seoSlug: slug,
              canonicalUrl: `/products/${slug}`,
              robotsTag: "index, follow",
              schemaMarkup: generateSchemaMarkup(product),
              openGraphTags: {
                title: product.name,
                description: product.description?.slice(0,160) || product.name,
                image: product.imageUrl || "",
                type: "product",
                url: `/products/${slug}`,
              },
            };
            product.seo = fallbackSeo;
            
            // Sync legacy fields
            product.seoTitle = fallbackSeo.pageTitle;
            product.seoDescription = fallbackSeo.metaDescription;
            product.metaKeywords = fallbackSeo.metaKeywords;
            
            product.markModified("seo");
            updatedProducts.push(product);
          }
        }

        try {
          await Promise.all(updatedProducts.map((p) => p.save()));
          logger?.log("generate_seo_bulk", "success", { count: updatedProducts.length });
          return {
            success: true,
            type: "seo_bulk_generated",
            reply: `✅ SEO generated for ${updatedProducts.length} product(s). Review them in the admin SEO dashboard or product editor.`,
            data: { count: updatedProducts.length, products: updatedProducts.map((pr) => ({ _id: pr._id, name: pr.name, seo: pr.seo })) },
          };
        } catch (err) {
          logger?.log("generate_seo_bulk", "error", { error: err.message });
          return { success: false, type: "error", error: "Failed to save bulk SEO metadata." };
        }
      }

      // Single product flow
      const requestedName = params.productName || params.productId;
      if (!requestedName) {
        return { success: false, type: "clarify", reply: "Which product would you like to generate SEO for? Please provide the product name." };
      }

      const verification = await safeguards.verifyProduct(requestedName);
      if (!verification.verified) return { success: false, type: "error", error: verification.error };

      const product = verification.product;

      try {
        // Try AI first
        const aiSeo = await generateSEOWithAI({ productName: product.name, description: product.description, category: product.category, price: product.price });
        product.seo = aiSeo;
        
        // Sync legacy fields for UI compatibility
        product.seoTitle = aiSeo.pageTitle;
        product.seoDescription = aiSeo.metaDescription;
        product.metaKeywords = aiSeo.metaKeywords;
      } catch (err) {
        const slug = generateSeoSlug(product.name);
        const fallbackSeo = {
          pageTitle: `${product.name} | AssignPro – Fast & Reliable`,
          metaDescription: `Buy ${product.name} from AssignPro. ${product.description?.slice(0,80) || "High-quality service"}. Order now!`,
          metaKeywords: `${product.name}, ${product.category || "assignment help"}, buy ${product.name}`,
          seoSlug: slug,
          canonicalUrl: `/products/${slug}`,
          robotsTag: "index, follow",
          schemaMarkup: generateSchemaMarkup(product),
          openGraphTags: {
            title: product.name,
            description: product.description?.slice(0,160) || product.name,
            image: product.imageUrl || "",
            type: "product",
            url: `/products/${slug}`,
          },
        };
        product.seo = fallbackSeo;
        
        // Sync legacy fields for UI compatibility
        product.seoTitle = fallbackSeo.pageTitle;
        product.seoDescription = fallbackSeo.metaDescription;
        product.metaKeywords = fallbackSeo.metaKeywords;
      }

      try {
        product.markModified("seo");
        await product.save();
        logger?.log("generate_seo", "success", { productId: product._id });
        return { success: true, type: "seo_generated", reply: `✅ SEO generated for "${product.name}"`, data: { productName: product.name, seo: product.seo } };
      } catch (err) {
        logger?.log("generate_seo", "error", { error: err.message });
        return { success: false, type: "error", error: "Failed to save SEO" };
      }
    },
  },

  // ── CONFIRM/SAVE SEO (admin acknowledgment) ──────────────────────────────────

  confirm_seo: {
    name: "confirm_seo",
    intent: "confirm_seo",
    requiresAuth: true,
    requiresAdmin: true,
    description: "Acknowledge SEO generation completion",
    parameters: {},
    handler: async (params, user, isAdmin, logger) => {
      const permCheck = safeguards.verifyPermission(user, "ADMIN");
      if (!permCheck.permitted) return { success: false, error: permCheck.error };

      logger?.log("confirm_seo", "success", { userId: user._id });

      return {
        success: true,
        type: "text",
        reply: `✅ SEO has been applied to the product. The metatags are now live and will help improve search visibility. You can continue generating SEO for other products or adjust individual fields as needed.`,
      };
    },
  },

  update_seo_field: {
    name: "update_seo_field",
    intent: "update_seo_field",
    requiresAuth: true,
    requiresAdmin: true,
    description: "Update a specific SEO field on a product",
    parameters: {
      productName: { type: "string", required: true },
      field:       { type: "string", required: true },
      value:       { type: "string", required: true },
    },
    handler: async (params, user, isAdmin, logger) => {
      const permCheck = safeguards.verifyPermission(user, "ADMIN");
      if (!permCheck.permitted) return { success: false, error: permCheck.error };

      const verification = await safeguards.verifyProduct(params.productId || params.productName);
      if (!verification.verified) return { success: false, error: verification.error };

      const product = verification.product;
      const allowedFields = ["pageTitle", "metaDescription", "metaKeywords", "seoSlug", "canonicalUrl", "robotsTag"];

      if (!allowedFields.includes(params.field)) {
        return { success: false, error: `Invalid field: ${params.field}. Allowed: ${allowedFields.join(", ")}` };
      }

      try {
        if (!product.seo) product.seo = {};
        product.seo[params.field] = params.value;
        
        // Sync legacy fields if applicable
        if (params.field === "pageTitle") product.seoTitle = params.value;
        if (params.field === "metaDescription") product.seoDescription = params.value;
        if (params.field === "metaKeywords") product.metaKeywords = params.value;
        
        product.markModified("seo");
        await product.save();

        logger?.log("update_seo_field", "success", { productId: product._id, field: params.field });

        return {
          success: true,
          type: "seo_generated",
          reply: `✅ Updated SEO field "${params.field}" for "${product.name}"`,
          data: { productName: product.name, seo: product.seo },
        };
      } catch (err) {
        return { success: false, error: "Failed to update SEO field" };
      }
    },
  },
};

export default additionalTools;
