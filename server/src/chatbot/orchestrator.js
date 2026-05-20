/**
 * Chat Orchestrator
 * Main entry point for chatbot messages
 * Handles intent routing, tool execution, and response composition
 */

import { intentRouter } from "./intentRouter.js";
import { toolRegistry } from "./toolRegistry.js";
import { additionalTools } from "./additionalTools.js";
import { responseComposer } from "./responseComposer.js";
import { actionLogger } from "./logger.js";
import { validators } from "./validators.js";
import { safeguards } from "./safeguards.js";
import { model } from "../config/gemini.js";

// Merge all tools
const allTools = { ...toolRegistry, ...additionalTools };

const pendingClarifications = new Map();

const setPendingClarification = (userId, intent, params, missingParams) => {
  pendingClarifications.set(userId, {
    intent,
    params,
    missing: [...missingParams],
    updatedAt: new Date().toISOString(),
  });
};

const clearPendingClarification = (userId) => {
  pendingClarifications.delete(userId);
};

const getPendingClarification = (userId) => pendingClarifications.get(userId);

export const chatOrchestrator = {
  /**
   * Main message handler
   * @param {string} message - User message
   * @param {Object} user - User object (null if not authenticated)
   * @param {Object} logger - Logger object (optional)
   * @returns {Object} - Response object
   */
  handleMessage: async (message, user, logger = actionLogger) => {
    // Merge all tools inside the handler to ensure we have the latest
    const allTools = { ...toolRegistry, ...additionalTools };
    
    const msg = (message || '').trim();

    // If the user (or anonymous session) was asked for missing info, use this follow-up as the missing value.
    if (msg) {
      const key = (user && user._id) ? user._id : '__ANON__';
      const pending = getPendingClarification(key);
      if (pending) {
        if (/^(cancel|never mind|stop|no)$/i.test(msg)) {
          clearPendingClarification(key);
          return responseComposer.text('Okay, I cancelled that request. What would you like to do next?');
        }

        const missingParam = pending.missing.shift();
        const newParams = { ...pending.params, [missingParam]: msg };

        if (pending.missing.length === 0) {
          clearPendingClarification(key);
          const tool = allTools[pending.intent];
          if (tool) {
            const result = await tool.handler(newParams, user, user?.role === 'ADMIN', logger);
            logger.log(`tool_execution_${pending.intent}`, result.success ? 'success' : 'error', {
              toolName: tool.name,
              responseType: result.type
            }, user?._id);
            return result;
          }
        } else {
          setPendingClarification(key, pending.intent, newParams, pending.missing);
          return responseComposer.clarification(
            `Thanks! I still need ${pending.missing.join(', ')} to continue.`,
            pending.missing.map((param) => `My ${param} is ...`)
          );
        }
      }
    }

    // Validation: Empty message
    if (!msg) {
      return responseComposer.noContext('Your message is empty. What can I help you with?');
    }

    // Validation: Message too long (prevent abuse)
    if (msg.length > 500) {
      return responseComposer.error('Message is too long (max 500 characters)');
    }

    try {
      // ===== STEP 1: Detect Intent =====
      let intentResult = intentRouter.classify(msg);
      
      // FORCED OVERRIDE: If message is "checkout", ensure it's handled by checkout_init
      // (This bypasses any mysterious classification or tool lookup issues)
      if (msg.toLowerCase() === 'checkout' || msg.toLowerCase().includes('i want to checkout')) {
        intentResult = { intent: 'checkout_init', confidence: 1.0 };
      }

      const intent = intentResult.intent;
      const confidence = intentResult.confidence;

      // Log intent
      logger.log('intent_classification', 'success', {
        intent,
        confidence,
        ambiguous: false
      }, user?._id);

      // If low confidence and NOT forced, ask for clarification
      if (confidence < 0.5 && intent !== 'checkout_init') {
        return responseComposer.help();
      }

      // Check for ambiguity (except for forced checkout)
      if (intent !== 'checkout_init' && safeguards.isAmbiguous(msg, intent)) {
        return responseComposer.help();
      }

      // ===== STEP 2: Extract Parameters =====
      const extractedParams = intentRouter.extract(msg, intent);

      // ===== STEP 3: Check Auth Requirements =====
      const tool = allTools[intent];

      if (!tool) {
        // Unknown intent - use AI for general inquiry
        return await chatOrchestrator.handleGeneralInquiry(msg, user, logger);
      }

      // Check authentication
      if (tool.requiresAuth && !user) {
        logger.log('auth_check', 'denied', { intent, reason: 'not_authenticated' });
        return responseComposer.authRequired();
      }

      // Check admin access
      if (tool.requiresAdmin && user && user.role !== 'ADMIN') {
        logger.log('permission_check', 'denied', { intent, reason: 'not_admin' }, user._id);
        return responseComposer.adminRequired();
      }

      // ===== STEP 4: Get Required Parameters =====
      const requiredParams = intentRouter.getRequiredParams(intent);
      const missingParams = requiredParams.filter(param => !extractedParams[param]);

      if (missingParams.length > 0) {
        logger.log('parameter_extraction', 'incomplete', { missing: missingParams }, user?._id);

        const key = (user && user._id) ? user._id : '__ANON__';
        setPendingClarification(key, intent, extractedParams, missingParams);

        // Ask for missing parameters
        const paramPrompts = {
          productName: 'Which product would you like?',
          quantity: 'How many would you like?',
          orderId: 'What\'s your order ID or order number?',
          query: 'What are you looking for?',
          email: 'What\'s your email address?',
          phone: 'What\'s your phone number?',
          address: 'What\'s your full address?',
          city: 'What\'s your city?',
          postalCode: 'What\'s your postal code?',
          name: 'What is the name of the product?',
          description: 'Could you give me a description for it?',
          price: 'What should the price be?',
          category: 'Which category does it belong to?'
        };

        const prompts = missingParams.map(p => paramPrompts[p] || `Please provide ${p}`);
        return responseComposer.clarification(
          `I need a bit more information:\n\n${prompts.map((p, i) => `${i + 1}. ${p}`).join('\n')}`,
          missingParams
        );
      }

      // ===== STEP 5: Hallucination Detection =====
      const hallucCheck = await safeguards.detectHallucination(intent, extractedParams);
      if (hallucCheck.hasHallucinations) {
        for (const flag of hallucCheck.flags) {
          logger.log('hallucination_detected', 'blocked', flag, user?._id);
        }
        // For high-severity hallucinations, return error
        const highSeverity = hallucCheck.flags.filter(f => f.severity === 'high');
        if (highSeverity.length > 0) {
          return responseComposer.error(highSeverity[0].message);
        }
      }

      // ===== STEP 6: Validate Parameters =====
      // Tool-specific validation happens in tool handler

      // ===== STEP 7: Execute Tool =====
      const result = await tool.handler(extractedParams, user, user?.role === 'ADMIN', logger);

      // Log tool execution
      logger.log(`tool_execution_${intent}`, result.success ? 'success' : 'error', {
        toolName: tool.name,
        responseType: result.type
      }, user?._id);

      // ===== STEP 8: Return Response =====
      return result;

    } catch (err) {
      // Log unexpected error
      logger.log('orchestrator_error', 'error', {
        error: err.message,
        stack: err.stack?.split('\n')[0]
      }, user?._id);

      return responseComposer.error('An unexpected error occurred. Please try again.');
    }
  },

  /**
   * Handle general inquiry (non-intent messages) using AI
   */
  handleGeneralInquiry: async (message, user, logger) => {
    const lowerMsg = message.toLowerCase();

    // Check for common questions (fast path)
    if (lowerMsg.includes('help') || lowerMsg.includes('what can')) {
      return responseComposer.help();
    }

    try {
      // Use AI for dynamic responses
      const result = await model.generateContent(message);
      const reply = await result.response.text();
      
      logger.log('general_inquiry_ai', 'success', { messageLength: message.length }, user?._id);
      
      return responseComposer.text(reply);
    } catch (err) {
      console.error("Chatbot AI Error:", err.message);
      
      // Fallback for AI failure or missing key
      if (lowerMsg.includes('pricing') || lowerMsg.includes('cost') || lowerMsg.includes('price')) {
        return responseComposer.text(
          '💰 Our pricing varies by service. Browse our catalog to see specific prices, or search for a particular service and I\'ll show you the cost!'
        );
      }

      if (lowerMsg.includes('delivery') || lowerMsg.includes('how long') || lowerMsg.includes('when')) {
        return responseComposer.text(
          '📦 Delivery times depend on the service. Most orders are processed within 24 hours. Check individual service details for specific timeframes.'
        );
      }

      if (lowerMsg.includes('return') || lowerMsg.includes('refund') || lowerMsg.includes('satisfaction')) {
        return responseComposer.text(
          '🔄 We offer a 30-day satisfaction guarantee. If you\'re not happy with your service, contact our support team for a refund.'
        );
      }

      if (lowerMsg.includes('contact') || lowerMsg.includes('support') || lowerMsg.includes('help')) {
        return responseComposer.text(
          '📞 You can reach our support team at support@assignpro.com or use the contact page. We\'re here to help!'
        );
      }

      // Suggest browsing as last resort
      logger.log('general_inquiry_fallback', 'success', { messageLength: message.length }, user?._id);
      return responseComposer.text(
        `I'm not sure about that, but I can help you:\n\n🔍 Search for services\n🛍️  Browse our catalog\n📦 Track your orders\n🎁 Get recommendations\n\nWhat would you like to do?`
      );
    }
  },

  /**
   * Handle confirmation response (e.g., "confirm delete")
   */
  handleConfirmation: async (confirmation, action, itemId, user, logger = actionLogger) => {
    if (!confirmation || !action) {
      return responseComposer.error('Invalid confirmation');
    }

    const confirmText = confirmation.toLowerCase().trim();
    const isConfirmed = confirmText.includes('confirm') || confirmText.includes('yes') || confirmText.includes('delete');

    if (!isConfirmed) {
      return responseComposer.text('Action cancelled.');
    }

    // Get the tool
    const tool = allTools[action];
    if (!tool) {
      return responseComposer.error('Invalid action');
    }

    // Execute tool with confirmed flag
    const params = { confirmed: true };
    if (itemId) params.productId = itemId;

    return await tool.handler(params, user, user?.role === 'ADMIN', logger);
  }
};

export default chatOrchestrator;
