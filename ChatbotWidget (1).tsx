/**
 * ChatbotWidget.tsx  –  Main Customer Chatbot
 *
 * Full in-chat flow:
 *   browse / search → recommendations → add to cart → view cart → checkout
 *
 * Single source of truth: the SERVER's `type` field drives every UI branch.
 * No client-side __CHECKOUT__ magic strings.  No duplicate keyword checks.
 */

import { useEffect, useState, useRef } from "react";
import { api } from "../api";
import ChatResponseRenderer from "./ChatResponseRenderer";

// ── Types ──────────────────────────────────────────────────────────────────

type BotResponse = {
  type: string;
  reply: string;
  data?: any;
  action?: string;
  itemId?: string;
  errors?: string[];
  success?: boolean;
  options?: string[];
};

type ChatMessage = {
  role: "user" | "bot";
  text: string;
  type?: string;
  data?: any;
  action?: string;
  itemId?: string;
  options?: string[];
};

// ── Component ──────────────────────────────────────────────────────────────

export const ChatbotWidget = () => {
  const [open, setOpen]         = useState(false);
  const [input, setInput]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "bot",
      text: "👋 Hi! I'm your AI Shopping Assistant.\n\nI can help you:\n🛍️  Browse & search products\n⭐ Get personalised recommendations\n🛒 Add items to your cart\n✅ Checkout right here in chat\n📦 Track your orders\n\nWhat can I do for you?",
      type: "text",
    },
  ]);

  const bodyRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  // ── Core send function ────────────────────────────────────────────────────

  const sendMessage = async (messageText?: string, meta?: { confirmationAction?: string; confirmationItemId?: string }) => {
    const text = (messageText ?? input).trim();
    if (!text || loading) return;

    setMessages(prev => [...prev, { role: "user", text }]);
    setInput("");
    setSuggestions([]);
    setLoading(true);

    try {
      const payload: any = { message: text };
      if (meta?.confirmationAction)  payload.confirmationAction  = meta.confirmationAction;
      if (meta?.confirmationItemId)  payload.confirmationItemId  = meta.confirmationItemId;

      const { data } = await api.post<BotResponse>("/chatbot/message", payload);

      setTimeout(() => {
        setMessages(prev => [
          ...prev,
          {
            role:    "bot",
            text:    data.reply,
            type:    data.type,
            data:    data.data,
            action:  data.action,
            itemId:  data.itemId,
            options: data.options,
          },
        ]);
        setLoading(false);
      }, 300);
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message || err?.response?.data?.error;
      setMessages(prev => [
        ...prev,
        {
          role: "bot",
          text: serverMsg ? `⚠️ ${serverMsg}` : "⚠️ Connection error. Make sure the backend is running.",
          type: "error",
        },
      ]);
      setLoading(false);
    }
  };

  // ── Action handlers passed to ChatResponseRenderer ────────────────────────

  /** User confirmed or cancelled a destructive action (e.g. delete product) */
  const handleConfirmation = (message: string, action: string, itemId: string) => {
    sendMessage(message, { confirmationAction: action, confirmationItemId: itemId });
  };

  /** Generic action callback (quick-reply chips, checkout form submit, etc.) */
  const handleAction = (action: string, params: any) => {
    if (action === "select") {
      // User clicked a clarification chip
      sendMessage(params.label);
    } else if (action === "add_to_cart_direct") {
      // User clicked "Add to Cart" on a recommendation card
      sendMessage(`add "${params.name}" to cart`);
    } else if (action === "checkout_now") {
      // User clicked Proceed to Checkout from the cart view
      sendMessage("checkout");
    } else if (action === "submit_checkout") {
      // User submitted the in-chat checkout form
      handleCheckoutSubmit(params);
    }
  };

  /** Submits the in-chat checkout form to /chatbot/message */
  const handleCheckoutSubmit = async (formData: any) => {
    setLoading(true);
    try {
      const { data } = await api.post<BotResponse>("/chatbot/message", {
        message: "confirm order",
        ...formData,
      });
      setMessages(prev => [
        ...prev,
        { role: "bot", text: data.reply, type: data.type, data: data.data },
      ]);
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message || err?.response?.data?.error;
      setMessages(prev => [
        ...prev,
        { role: "bot", text: serverMsg || "Failed to place order.", type: "error" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // ── Input suggestions ─────────────────────────────────────────────────────

  useEffect(() => {
    const q = input.trim();
    if (q.length < 2) { setSuggestions([]); return; }

    const timer = window.setTimeout(async () => {
      try {
        const { data } = await api.get<string[]>("/chatbot/suggestions", { params: { q } });
        setSuggestions(data.slice(0, 5));
      } catch {
        setSuggestions([]);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [input]);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="chatbot-container">
      {/* FAB */}
      <button
        className={`chatbot-fab ${open ? "open" : ""}`}
        onClick={() => setOpen(!open)}
        title="AI Shopping Assistant"
        aria-label="Toggle chat"
      >
        {open ? "✕" : "💬"}
      </button>

      {/* Panel */}
      {open && (
        <div className="chatbot-panel" role="dialog" aria-label="AI Shopping Assistant">
          {/* Header */}
          <div className="chatbot-header">
            <div className="header-info">
              <span className="header-avatar">🤖</span>
              <div>
                <h4>AssignPro Assistant</h4>
                <span className="header-status">● Online</span>
              </div>
            </div>
            <button className="close-btn" onClick={() => setOpen(false)} title="Close">✕</button>
          </div>

          {/* Messages */}
          <div className="chatbot-body" ref={bodyRef}>
            {messages.map((m, idx) => (
              <div key={idx} className={`chat-message chat-${m.role}`}>
                {m.role === "bot" && <span className="msg-avatar">🤖</span>}
                <div className="msg-content">
                  {m.type && m.type !== "text" && m.type !== "error" ? (
                    <ChatResponseRenderer
                      response={{
                        type:    m.type,
                        reply:   m.text,
                        data:    m.data,
                        action:  m.action,
                        itemId:  m.itemId,
                        options: m.options,
                      }}
                      onConfirm={handleConfirmation}
                      onAction={handleAction}
                    />
                  ) : (
                    <div className={`msg-text ${m.type === "error" ? "msg-error" : ""}`}>
                      {m.text.split("\n").map((line, i) => (
                        <p key={i}>{line || <br />}</p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="chat-message chat-bot">
                <span className="msg-avatar">🤖</span>
                <div className="msg-loading">
                  <span /><span /><span />
                </div>
              </div>
            )}
          </div>

          {/* Suggestions */}
          {suggestions.length > 0 && (
            <div className="chat-suggestions">
              {suggestions.map((s, i) => (
                <button key={i} className="suggestion-chip" onClick={() => sendMessage(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Quick-action chips shown at start */}
          {messages.length <= 1 && !loading && (
            <div className="chat-suggestions">
              {["Browse products", "Recommendations", "My cart", "Track my order"].map((q, i) => (
                <button key={i} className="suggestion-chip" onClick={() => sendMessage(q)}>
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="chatbot-input-area">
            <div className="input-wrapper">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder="Ask me anything…"
                disabled={loading}
                className="chat-input"
                aria-label="Chat input"
              />
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                className="send-btn"
                aria-label="Send"
              >
                ➤
              </button>
            </div>
            <small>Powered by AI · Your personal shopping assistant</small>
          </div>
        </div>
      )}

      <style>{chatbotStyles}</style>
    </div>
  );
};

// ── Styles ─────────────────────────────────────────────────────────────────

const chatbotStyles = `
.chatbot-container { position: relative; z-index: 9999; }

.chatbot-fab {
  position: fixed; bottom: 24px; right: 24px;
  width: 58px; height: 58px; border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white; border: none; cursor: pointer;
  font-size: 24px; display: flex; align-items: center; justify-content: center;
  box-shadow: 0 4px 20px rgba(102,126,234,0.45);
  transition: all 0.3s ease;
}
.chatbot-fab:hover { transform: scale(1.08); box-shadow: 0 6px 28px rgba(102,126,234,0.55); }
.chatbot-fab.open { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }

.chatbot-panel {
  position: fixed; bottom: 92px; right: 24px;
  width: 390px; max-height: 620px;
  background: #ffffff; border-radius: 16px;
  box-shadow: 0 8px 48px rgba(0,0,0,0.18);
  display: flex; flex-direction: column;
  animation: chatSlideIn 0.3s cubic-bezier(0.34,1.56,0.64,1);
  overflow: hidden;
}
@keyframes chatSlideIn {
  from { opacity: 0; transform: translateY(24px) scale(0.96); }
  to   { opacity: 1; transform: translateY(0)   scale(1);    }
}

.chatbot-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 14px 16px; display: flex; justify-content: space-between; align-items: center;
}
.header-info { display: flex; align-items: center; gap: 10px; }
.header-avatar { font-size: 22px; }
.chatbot-header h4 { margin: 0; color: white; font-size: 14px; font-weight: 600; }
.header-status { font-size: 11px; color: rgba(255,255,255,0.85); }
.close-btn { background: none; border: none; color: white; font-size: 18px; cursor: pointer; padding: 0; opacity: 0.8; transition: opacity 0.2s; }
.close-btn:hover { opacity: 1; }

.chatbot-body {
  flex: 1; overflow-y: auto; padding: 16px;
  display: flex; flex-direction: column; gap: 10px;
  scroll-behavior: smooth;
}
.chatbot-body::-webkit-scrollbar { width: 4px; }
.chatbot-body::-webkit-scrollbar-thumb { background: #e0e0e0; border-radius: 4px; }

.chat-message { display: flex; gap: 8px; animation: msgIn 0.25s ease; }
@keyframes msgIn { from { opacity:0; transform: translateY(8px); } to { opacity:1; transform: translateY(0); } }
.chat-bot  { justify-content: flex-start; }
.chat-user { justify-content: flex-end; }
.msg-avatar { font-size: 18px; flex-shrink: 0; margin-top: 4px; }
.msg-content { max-width: 290px; }

.msg-text {
  background: #f4f4f7; padding: 10px 13px;
  border-radius: 12px; border-bottom-left-radius: 3px;
  font-size: 13px; line-height: 1.5; color: #1a1a2e;
}
.chat-user .msg-text {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white; border-radius: 12px; border-bottom-right-radius: 3px;
}
.msg-text p { margin: 0 0 2px; }
.msg-error { background: #fff0f0 !important; color: #c0392b !important; border-left: 3px solid #e74c3c; }

.msg-loading { display: flex; gap: 5px; padding: 12px 14px; background: #f4f4f7; border-radius: 12px; }
.msg-loading span { width: 7px; height: 7px; border-radius: 50%; background: #667eea; animation: typingBounce 1.3s infinite; }
.msg-loading span:nth-child(2) { animation-delay: 0.18s; }
.msg-loading span:nth-child(3) { animation-delay: 0.36s; }
@keyframes typingBounce { 0%,60%,100% { transform: translateY(0); opacity:0.5; } 30% { transform: translateY(-5px); opacity:1; } }

.chat-suggestions { display: flex; flex-wrap: wrap; gap: 6px; padding: 4px 16px 8px; }
.suggestion-chip {
  background: #f0f0f7; border: 1px solid #d8d8ec;
  border-radius: 20px; padding: 5px 12px; font-size: 12px;
  cursor: pointer; color: #5a5aaa; transition: all 0.18s;
}
.suggestion-chip:hover { background: #667eea; color: white; border-color: #667eea; }

.chatbot-input-area { padding: 10px 14px 12px; border-top: 1px solid #ebebf0; background: #fafafc; }
.input-wrapper { display: flex; gap: 8px; margin-bottom: 6px; }
.chat-input {
  flex: 1; border: 1.5px solid #ddddf0; border-radius: 8px;
  padding: 9px 13px; font-size: 13px; outline: none; background: white;
  transition: border-color 0.2s;
}
.chat-input:focus { border-color: #667eea; }
.send-btn {
  background: #667eea; color: white; border: none; border-radius: 8px;
  padding: 9px 13px; cursor: pointer; font-size: 15px; transition: all 0.2s;
}
.send-btn:hover:not(:disabled) { background: #5568d3; }
.send-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.chatbot-input-area small { display: block; text-align: center; font-size: 11px; color: #aaa; }

@media (max-width: 480px) {
  .chatbot-panel { width: calc(100vw - 32px); right: 16px; bottom: 80px; max-height: 75vh; }
}
`;
