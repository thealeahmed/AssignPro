import express from "express";
import Stripe from "stripe";
import { auth } from "../middleware/auth.js";

const router = express.Router();

// Lazy load Stripe with environment variable
let stripe = null;
const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY not configured");
  }
  if (!stripe) {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return stripe;
};

// Create payment intent
router.post("/create-payment-intent", auth, async (req, res) => {
  try {
    const stripeClient = getStripe();
    const { amount } = req.body;

    if (!amount || amount < 50) {
      return res.status(400).json({ message: "Invalid amount" });
    }

    const paymentIntent = await stripeClient.paymentIntents.create({
      amount, // Amount in cents
      currency: "usd",
      metadata: {
        userId: req.user.id,
        timestamp: new Date().toISOString(),
      },
    });

    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    console.error("Payment intent error:", error);
    res.status(500).json({ message: error.message });
  }
});

// Confirm payment
router.post("/confirm-payment/:paymentIntentId", auth, async (req, res) => {
  try {
    const stripeClient = getStripe();
    const { paymentIntentId } = req.params;

    const paymentIntent = await stripeClient.paymentIntents.retrieve(paymentIntentId);

    if (!paymentIntent) {
      return res.status(404).json({ message: "Payment intent not found" });
    }

    if (paymentIntent.status !== "succeeded") {
      return res.status(400).json({ message: "Payment not completed" });
    }

    res.json({
      success: true,
      paymentIntentId,
      amount: paymentIntent.amount / 100, // Convert back to dollars
      status: paymentIntent.status,
    });
  } catch (error) {
    console.error("Payment confirmation error:", error);
    res.status(500).json({ message: error.message });
  }
});

// Webhook to handle Stripe events (for production)
router.post("/webhook", express.raw({ type: "application/json" }), async (req, res) => {
  const sig = req.headers["stripe-signature"];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !endpointSecret) {
    return res.status(400).send("Missing signature or webhook secret");
  }

  try {
    const stripeClient = getStripe();
    const event = stripeClient.webhooks.constructEvent(req.body, sig, endpointSecret);

    switch (event.type) {
      case "payment_intent.succeeded":
        console.log("PaymentIntent succeeded:", event.data.object);
        break;

      case "payment_intent.payment_failed":
        console.log("PaymentIntent failed:", event.data.object);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    res.status(400).send(`Webhook Error: ${error.message}`);
  }
});

export default router;
