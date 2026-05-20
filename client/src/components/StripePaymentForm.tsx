import { useState, useEffect, useRef } from "react";
import { api } from "../api";
import { useToast } from "./Toast";

declare global {
  interface Window {
    Stripe: any;
  }
}

interface StripePaymentFormProps {
  amount: number;
  onSuccess: (paymentIntentId: string) => void;
  onError: (error: string) => void;
  loading?: boolean;
}

export const StripePaymentForm = ({ amount, onSuccess, onError, loading = false }: StripePaymentFormProps) => {
  const [processing, setProcessing] = useState(false);
  const [stripeInitialized, setStripeInitialized] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const stripeRef = useRef<any>(null);
  const elementsRef = useRef<any>(null);
  const cardRef = useRef<any>(null);
  const toast = useToast();

  useEffect(() => {
    // Load Stripe.js from CDN
    if (!window.Stripe) {
      const script = document.createElement("script");
      script.src = "https://js.stripe.com/v3/";
      script.async = true;
      script.onload = () => {
        const publicKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY;
        if (publicKey && window.Stripe) {
          stripeRef.current = window.Stripe(publicKey);
          elementsRef.current = stripeRef.current.elements();
          setStripeInitialized(true);
        }
      };
      document.head.appendChild(script);
    } else {
      const publicKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY;
      if (publicKey) {
        stripeRef.current = window.Stripe(publicKey);
        elementsRef.current = stripeRef.current.elements();
        setStripeInitialized(true);
      }
    }
  }, []);

  useEffect(() => {
    if (stripeInitialized && elementsRef.current && !cardRef.current) {
      const cardElement = elementsRef.current.create("card", {
        style: {
          base: {
            fontSize: "16px",
            color: "#424770",
            fontFamily: "'DM Sans', sans-serif",
            "::placeholder": {
              color: "#aab7c4"
            }
          },
          invalid: {
            color: "#fa755a",
            iconColor: "#fa755a"
          }
        }
      });
      cardElement.mount("#card-element");
      cardElement.on("change", (event) => {
        if (event.error) {
          setCardError(event.error.message);
        } else {
          setCardError(null);
        }
      });
      cardRef.current = cardElement;
    }
  }, [stripeInitialized]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!stripeRef.current || !cardRef.current) {
      setCardError("Stripe not loaded. Please refresh the page.");
      return;
    }

    if (cardError) {
      setCardError("Please fix card errors before proceeding");
      return;
    }

    setProcessing(true);

    try {
      // Create payment intent on backend
      const { data: clientSecret } = await api.post("/payments/create-payment-intent", {
        amount: Math.round(amount * 100), // Convert to cents
      });

      if (!clientSecret || !clientSecret.clientSecret) {
        throw new Error("Failed to create payment intent");
      }

      // Confirm payment with Stripe
      const result = await stripeRef.current.confirmCardPayment(clientSecret.clientSecret, {
        payment_method: {
          card: cardRef.current,
          billing_details: {}
        }
      });

      if (result.error) {
        setCardError(result.error.message || "Payment failed");
        onError(result.error.message || "Payment failed");
      } else if (result.paymentIntent && result.paymentIntent.status === "succeeded") {
        onSuccess(result.paymentIntent.id);
      } else {
        const errorMsg = "Payment incomplete or declined";
        setCardError(errorMsg);
        onError(errorMsg);
      }
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || error?.message || "Payment processing failed";
      setCardError(errorMsg);
      onError(errorMsg);
    } finally {
      setProcessing(false);
    }
  };

  if (!stripeInitialized) {
    return (
      <div style={{ padding: "16px", textAlign: "center", color: "var(--brand-gray-600)" }}>
        Loading payment form...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ width: "100%" }}>
      <div 
        id="card-element" 
        style={{
          border: "2px solid var(--brand-gray-200)",
          borderRadius: "var(--radius-md)",
          padding: "12px 14px",
          marginBottom: "16px",
          backgroundColor: "#fff"
        }}
      />
      
      {cardError && (
        <div style={{
          color: "var(--brand-danger)",
          fontSize: "14px",
          marginBottom: "16px",
          padding: "8px 12px",
          background: "rgba(239, 68, 68, 0.1)",
          borderRadius: "var(--radius-sm)"
        }}>
          {cardError}
        </div>
      )}

      <button
        type="submit"
        disabled={processing || loading || !stripeInitialized}
        className="btn btn-cart"
        style={{ width: "100%", justifyContent: "center" }}
      >
        {processing ? "Processing payment..." : `Pay $${amount.toFixed(2)}`}
      </button>
    </form>
  );
};
