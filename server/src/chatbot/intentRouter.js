/**
 * intentRouter.js  –  UPGRADED
 *
 * Changes vs original:
 * 1. "confirm order" message (from in-chat form submission) routes to checkout_complete
 * 2. show_recommendations recognises more natural language
 * 3. Cleanup: no changes to the core classify/extract/getRequiredParams API
 */

const matches = (message, patterns) =>
  patterns.some(pattern =>
    typeof pattern === "string" ? message.includes(pattern.toLowerCase()) : pattern.test(message)
  );

export const intentRouter = {

  classify: (message) => {
    const msg = message.toLowerCase().trim();

    // ── CHECKOUT COMPLETE (in-chat form submit) ─────────────────────────────
    // When the user submits the in-chat checkout form, the widget sends "confirm order"
    if (matches(msg, [
      /^confirm order/i,
      /^place.*order/i,
      /^finish.*checkout/i,
    ])) {
      return { intent: "checkout_complete", confidence: 1.0 };
    }

    // ── CHECKOUT INIT ───────────────────────────────────────────────────────
    if (matches(msg, [
      /ready.*to.*checkout/i,
      /proceed.*checkout/i,
      /buy.*now/i,
      /checkout/i,
      /complete.*purchase/i,
      /start.*checkout/i,
      /go.*to.*checkout/i,
      /i want to checkout/i,
    ])) {
      return { intent: "checkout_init", confidence: 0.95 };
    }

    // ── RECOMMENDATIONS ─────────────────────────────────────────────────────
    if (matches(msg, [
      /recommend/i,
      /suggest.*product/i,
      /suggest.*service/i,
      /what.*should.*buy/i,
      /what.*should.*i.*get/i,
      /popular.*product/i,
      /popular.*service/i,
      /trending/i,
      /best.*product/i,
      /top.*pick/i,
      /what.*s.*good/i,
      /what.*s.*hot/i,
    ])) {
      return { intent: "show_recommendations", confidence: 0.9 };
    }

    // ── BROWSE ──────────────────────────────────────────────────────────────
    if (matches(msg, [
      /^show.*service/i,
      /^show.*product/i,
      /what.*service.*available/i,
      /what.*you.*offer/i,
      /list.*service/i,
      /browse/i,
      /catalog/i,
    ])) {
      return { intent: "browse_products", confidence: 0.9 };
    }

    // ── SEARCH ──────────────────────────────────────────────────────────────
    if (matches(msg, [
      /search for/i,
      /find.*for/i,
      /looking for/i,
      /what.*under.*\$/i,
      /cheapest/i,
      /most expensive/i,
    ])) {
      return { intent: "search_products", confidence: 0.85, extract: "query" };
    }

    // ── VIEW PRODUCT ─────────────────────────────────────────────────────────
    if (matches(msg, [
      /tell.*about/i,
      /details of/i,
      /more info.*about/i,
      /show.*details/i,
      /price of/i,
    ])) {
      return { intent: "view_product_details", confidence: 0.85, extract: "productName" };
    }

    // ── ADD TO CART ──────────────────────────────────────────────────────────
    if (matches(msg, [
      /add.*to.*cart/i,
      /i want.*to.*buy/i,
      /add.*to.*bag/i,
      /buy.*for me/i,
      /add this/i,
    ])) {
      return { intent: "add_to_cart", confidence: 0.9, extract: ["productName", "quantity"] };
    }

    // ── UPDATE CART ──────────────────────────────────────────────────────────
    if (matches(msg, [
      /change.*quantity/i,
      /update.*cart/i,
      /modify.*order/i,
      /increase.*quantity/i,
      /decrease.*quantity/i,
    ])) {
      return { intent: "update_cart", confidence: 0.85, extract: ["productName", "quantity"] };
    }

    // ── VIEW CART ────────────────────────────────────────────────────────────
    if (matches(msg, [
      /show.*cart/i,
      /what.*in.*cart/i,
      /my.*cart/i,
      /cart items/i,
      /view.*cart/i,
    ])) {
      return { intent: "view_cart", confidence: 0.9 };
    }

    // ── ORDER TRACKING ───────────────────────────────────────────────────────
    if (matches(msg, [
      /track.*order/i,
      /where.*my.*order/i,
      /status.*of.*order/i,
      /my.*order/i,
      /order.*number/i,
      /when.*will.*i.*get/i,
    ])) {
      return { intent: "track_order", confidence: 0.9, extract: "orderId" };
    }

    // ── ADMIN: CREATE PRODUCT ─────────────────────────────────────────────────
    if (matches(msg, [
      /create.*product/i,
      /^add\s+product$/i,
      /add.*new.*product/i,
      /create.*service/i,
      /new.*product.*please/i,
      /add.*to.*catalog/i,
    ])) {
      return { intent: "create_product", confidence: 0.85, requiresAdmin: true };
    }

    // ── ADMIN: UPDATE PRODUCT ─────────────────────────────────────────────────
    if (matches(msg, [
      /update.*product/i,
      /edit.*product/i,
      /modify.*product/i,
      /change.*product/i,
      /adjust.*price/i,
    ])) {
      return { intent: "update_product", confidence: 0.8, requiresAdmin: true, extract: ["productName", "field", "value"] };
    }

    // ── ADMIN: DELETE PRODUCT ─────────────────────────────────────────────────
    if (matches(msg, [
      /delete.*product/i,
      /remove.*product/i,
      /kill.*product/i,
      /discontinue.*product/i,
    ])) {
      return { intent: "delete_product", confidence: 0.85, requiresAdmin: true, extract: "productName" };
    }

    // ── ADMIN: GENERATE SEO ───────────────────────────────────────────────────
    if (matches(msg, [
      /generate.*seo/i,
      /create.*seo/i,
      /make.*seo/i,
      /optimize.*seo/i,
      /seo.*for/i,
    ])) {
      return { intent: "generate_seo", confidence: 0.9, requiresAdmin: true, extract: "productName" };
    }

    // ── ADMIN: CONFIRM/ADD SEO ────────────────────────────────────────────────
    if (matches(msg, [
      /add.*seo/i,
      /save.*seo/i,
      /apply.*seo/i,
      /approve.*seo/i,
      /confirm.*seo/i,
      /yes.*seo/i,
      /^add seo$/i,
      /^save seo$/i,
      /^confirm$/i,
      /^yes$/i,
    ])) {
      return { intent: "confirm_seo", confidence: 0.9, requiresAdmin: true };
    }

    // ── ADMIN: UPDATE SEO FIELD ────────────────────────────────────────────────
    if (matches(msg, [
      /set.*seo/i,
      /update.*seo.*field/i,
      /change.*seo/i,
      /modify.*meta/i,
    ])) {
      return { intent: "update_seo_field", confidence: 0.8, requiresAdmin: true, extract: ["productName", "field", "value"] };
    }

    // ── GENERAL ──────────────────────────────────────────────────────────────
    return { intent: "general_inquiry", confidence: 0.5 };
  },

  extract: (message, intent) => {
    const extracted = {};
    const msg = message.trim();

    switch (intent) {
      case "search_products":
      case "view_product_details":
      case "create_product":
      case "update_product":
      case "delete_product":
      case "generate_seo": {
        const quoted = msg.match(/"([^"]+)"|'([^']+)'/);
        if (quoted) {
          extracted.productName = quoted[1] || quoted[2];
        } else {
          const match = msg.match(/for\s+"?([^"\.!?]+)"?/i);
          if (match) extracted.productName = match[1].trim();
        }
        break;
      }

      case "add_to_cart":
      case "update_cart": {
        const qMatch = msg.match(/(\d+)\s*(?:unit|qty|quantity|item|copy|piece)/i);
        if (qMatch) extracted.quantity = parseInt(qMatch[1]);
        const pMatch = msg.match(/for\s+"?([^"\.!?]+)"?/i) || msg.match(/add\s+"?([^"\.!?]+)"?\s+to/i);
        if (pMatch) extracted.productName = pMatch[1].trim();
        break;
      }

      case "track_order": {
        const oMatch = msg.match(/#?(\w{6,})|order\s+id\s+([a-z0-9]+)/i);
        if (oMatch) extracted.orderId = oMatch[1] || oMatch[2];
        break;
      }

      case "update_seo_field": {
        if (msg.includes("title"))       extracted.field = "pageTitle";
        if (msg.includes("description")) extracted.field = "metaDescription";
        if (msg.includes("keywords"))    extracted.field = "metaKeywords";
        const vMatch = msg.match(/to\s+"?([^"\.]+)"?/i);
        if (vMatch) extracted.value = vMatch[1].trim();
        break;
      }
    }

    return extracted;
  },

  getRequiredParams: (intent) => {
    const required = {
      browse_products:      [],
      search_products:      ["query"],
      view_product_details: ["productName"],
      add_to_cart:          ["productName"],
      update_cart:          ["productName", "quantity"],
      view_cart:            [],
      checkout_init:        [],
      checkout_complete:    [],   // params come from the form via req.body, not extracted from text
      show_recommendations: [],
      track_order:          ["orderId"],
      create_product:       ["name", "description", "price", "category"],
      update_product:       ["productName", "field", "value"],
      delete_product:       ["productName"],
      generate_seo:         ["productName"],
      confirm_seo:          [],
      update_seo_field:     ["productName", "field", "value"],
      general_inquiry:      [],
    };
    return required[intent] || [];
  },

  getOptionalParams: (intent) => {
    const optional = {
      add_to_cart:     ["quantity", "priceOffered"],
      search_products: ["minPrice", "maxPrice", "category"],
      update_product:  ["newValue"],
    };
    return optional[intent] || [];
  },
};
