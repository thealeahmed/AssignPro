import { useEffect, useState, useRef } from "react";
import { api } from "../api";
import ChatResponseRenderer from "./ChatResponseRenderer";

// ── Types ──────────────────────────────────────────────────────────────────

type BotResponse = {
  type: string; reply: string; data?: any;
  action?: string; itemId?: string; errors?: string[]; success?: boolean; options?: string[];
};

type ChatMessage = {
  role: "user" | "bot";
  text: string; type?: string; data?: any;
  action?: string; itemId?: string; options?: string[];
};

// ── Quick chips shown at start ─────────────────────────────────────────────

const QUICK_CHIPS = [
  { label:"🛍️  Browse Products",   msg:"show me products" },
  { label:"⭐ Recommendations",    msg:"recommend something" },
  { label:"🛒 My Cart",            msg:"show my cart" },
  { label:"📦 Track Order",        msg:"track my order" },
];

// ── Component ──────────────────────────────────────────────────────────────

export const ChatbotWidget = () => {
  const [open, setOpen]         = useState(false);
  const [input, setInput]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [suggestions, setSugg]  = useState<string[]>([]);
  const [unread, setUnread]     = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "bot",
      text: "Hey there! 👋\n\nI'm your AI shopping assistant.\n\nI can help you browse, recommend, add to cart, and checkout — all right here.",
      type: "text",
    },
  ]);

  const bodyRef   = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (open) { setUnread(0); setTimeout(() => inputRef.current?.focus(), 300); }
  }, [open]);

  // ── Send ──────────────────────────────────────────────────────────────────

  const sendMessage = async (
    messageText?: string,
    meta?: { confirmationAction?: string; confirmationItemId?: string }
  ) => {
    const text = (messageText ?? input).trim();
    if (!text || loading) return;

    setMessages(prev => [...prev, { role: "user", text }]);
    setInput("");
    setSugg([]);
    setLoading(true);

    try {
      const payload: any = { message: text };
      if (meta?.confirmationAction) payload.confirmationAction  = meta.confirmationAction;
      if (meta?.confirmationItemId) payload.confirmationItemId  = meta.confirmationItemId;

      const { data } = await api.post<BotResponse>("/chatbot/message", payload);

      setTimeout(() => {
        setMessages(prev => [
          ...prev,
          { role:"bot", text:data.reply, type:data.type, data:data.data,
            action:data.action, itemId:data.itemId, options:data.options },
        ]);
        if (!open) setUnread(u => u + 1);
        setLoading(false);
      }, 400);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.response?.data?.error;
      setMessages(prev => [
        ...prev,
        { role:"bot", text: msg ? `⚠️ ${msg}` : "⚠️ Connection error. Is the backend running?", type:"error" },
      ]);
      setLoading(false);
    }
  };

  const handleConfirmation = (message: string, action: string, itemId: string) =>
    sendMessage(message, { confirmationAction: action, confirmationItemId: itemId });

  const handleAction = (action: string, params: any) => {
    if (action === "select")               sendMessage(params.label);
    else if (action === "add_to_cart_direct") sendMessage(`add "${params.name}" to cart`);
    else if (action === "checkout_now")    sendMessage("checkout");
    else if (action === "submit_checkout") handleCheckoutSubmit(params);
  };

  const handleCheckoutSubmit = async (formData: any) => {
    setLoading(true);
    try {
      const { data } = await api.post<BotResponse>("/chatbot/message", { message:"confirm order", ...formData });
      setMessages(prev => [...prev, { role:"bot", text:data.reply, type:data.type, data:data.data }]);
    } catch (err: any) {
      setMessages(prev => [...prev, { role:"bot", text:"Failed to place order.", type:"error" }]);
    } finally { setLoading(false); }
  };

  // Autocomplete
  useEffect(() => {
    const q = input.trim();
    if (q.length < 2) { setSugg([]); return; }
    const t = window.setTimeout(async () => {
      try {
        const { data } = await api.get<string[]>("/chatbot/suggestions", { params:{ q } });
        setSugg(data.slice(0, 5));
      } catch { setSugg([]); }
    }, 220);
    return () => window.clearTimeout(t);
  }, [input]);

  const showQuickChips = messages.length <= 1;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      {/* ── Injected global styles ─────────────────────────────────────── */}
      <style>{CHATBOT_STYLES}</style>

      <div className="cb-root">
        {/* FAB */}
        <button
          className={`cb-fab ${open ? "cb-fab--open" : ""}`}
          onClick={() => setOpen(o => !o)}
          aria-label="Toggle chat"
        >
          <span className="cb-fab-icon">{open ? "✕" : "💬"}</span>
          {!open && unread > 0 && <span className="cb-badge">{unread}</span>}
          {/* Pulse ring */}
          {!open && <span className="cb-fab-ring" />}
        </button>

        {/* Panel */}
        {open && (
          <div className="cb-panel">
            {/* Noise texture overlay */}
            <div className="cb-noise" />

            {/* Header */}
            <div className="cb-header">
              <div className="cb-header-avatar">
                <span>🤖</span>
                <span className="cb-online-dot" />
              </div>
              <div className="cb-header-text">
                <div className="cb-header-name">AssignPro AI</div>
                <div className="cb-header-status">
                  <span className="cb-status-dot" />
                  Online · replies instantly
                </div>
              </div>
              <button className="cb-close" onClick={() => setOpen(false)}>✕</button>
            </div>

            {/* Messages */}
            <div className="cb-body" ref={bodyRef}>
              {/* Date divider */}
              <div className="cb-date-pill">Today</div>

              {messages.map((m, idx) => (
                <div key={idx} className={`cb-msg-row cb-msg-row--${m.role}`}>
                  {m.role === "bot" && <div className="cb-bot-avatar">🤖</div>}
                  <div className="cb-bubble-wrap">
                    <div className={`cb-bubble cb-bubble--${m.role} ${m.type === "error" ? "cb-bubble--error" : ""}`}>
                      {m.type && m.type !== "text" && m.type !== "error" ? (
                        <ChatResponseRenderer
                          response={{ type:m.type, reply:m.text, data:m.data, action:m.action, itemId:m.itemId, options:m.options }}
                          onConfirm={handleConfirmation}
                          onAction={handleAction}
                        />
                      ) : (
                        <div className="cb-text">
                          {m.text.split("\n").map((line, i) => <p key={i}>{line || <br/>}</p>)}
                        </div>
                      )}
                    </div>
                    {/* Quick chips after first bot message */}
                    {showQuickChips && idx === 0 && m.role === "bot" && (
                      <div className="cb-quick-chips">
                        {QUICK_CHIPS.map((c, i) => (
                          <button key={i} className="cb-chip" onClick={() => sendMessage(c.msg)}>{c.label}</button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Typing */}
              {loading && (
                <div className="cb-msg-row cb-msg-row--bot">
                  <div className="cb-bot-avatar">🤖</div>
                  <div className="cb-typing">
                    <span/><span/><span/>
                  </div>
                </div>
              )}
            </div>

            {/* Autocomplete suggestions */}
            {suggestions.length > 0 && (
              <div className="cb-suggestions">
                {suggestions.map((s, i) => (
                  <button key={i} className="cb-suggestion" onClick={() => sendMessage(s)}>{s}</button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="cb-input-area">
              <div className="cb-input-row">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                  placeholder="Ask me anything…"
                  disabled={loading}
                  className="cb-input"
                />
                <button
                  onClick={() => sendMessage()}
                  disabled={!input.trim() || loading}
                  className="cb-send"
                  aria-label="Send"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                  </svg>
                </button>
              </div>
              <p className="cb-footer-text">Powered by AI · End-to-end secure</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

// ── Styles ─────────────────────────────────────────────────────────────────

const CHATBOT_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&display=swap');

.cb-root { position: fixed; bottom: 24px; right: 24px; z-index: 99999; font-family: 'DM Sans', system-ui, sans-serif; }

/* ── FAB ─────────────────────────────────────────────── */
.cb-fab {
  position: relative;
  width: 60px; height: 60px; border-radius: 50%;
  background: linear-gradient(135deg, #0ea5e9 0%, #6366f1 60%, #a855f7 100%);
  border: none; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 8px 32px rgba(99,102,241,0.5), 0 2px 8px rgba(0,0,0,0.3);
  transition: transform 0.25s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.25s;
}
.cb-fab:hover { transform: scale(1.12); box-shadow: 0 12px 40px rgba(99,102,241,0.65), 0 2px 12px rgba(0,0,0,0.4); }
.cb-fab--open { background: linear-gradient(135deg, #f43f5e, #ec4899); box-shadow: 0 8px 32px rgba(244,63,94,0.4); }
.cb-fab-icon { font-size: 22px; line-height: 1; }
.cb-badge {
  position: absolute; top: -4px; right: -4px;
  width: 20px; height: 20px; border-radius: 50%;
  background: #f43f5e; color: white; font-size: 11px; font-weight: 700;
  display: flex; align-items: center; justify-content: center;
  border: 2px solid #060810;
}
.cb-fab-ring {
  position: absolute; inset: -6px; border-radius: 50%;
  border: 2px solid rgba(99,102,241,0.5);
  animation: cbRingPulse 2.5s ease-in-out infinite;
}
@keyframes cbRingPulse {
  0%,100% { opacity: 0.5; transform: scale(1); }
  50%      { opacity: 0;   transform: scale(1.3); }
}

/* ── Panel ───────────────────────────────────────────── */
.cb-panel {
  position: absolute; bottom: 72px; right: 0;
  width: 380px; height: min(600px, 80vh);
  background: rgba(13, 17, 23, 0.92);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  box-shadow:
    0 32px 80px rgba(0,0,0,0.6),
    0 0 0 1px rgba(255,255,255,0.04) inset,
    0 2px 0 rgba(255,255,255,0.08) inset;
  display: flex; flex-direction: column; overflow: hidden;
  animation: cbSlideUp 0.35s cubic-bezier(0.34,1.56,0.64,1);
}
@keyframes cbSlideUp {
  from { opacity:0; transform: scale(0.88) translateY(24px); }
  to   { opacity:1; transform: scale(1)    translateY(0);    }
}

/* Noise texture */
.cb-noise {
  position: absolute; inset: 0; border-radius: 20px; pointer-events: none; z-index: 0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
  opacity: 0.4;
}

/* ── Header ──────────────────────────────────────────── */
.cb-header {
  position: relative; z-index: 1;
  display: flex; align-items: center; gap: 12px;
  padding: 16px 18px;
  background: linear-gradient(135deg, rgba(14,165,233,0.15), rgba(99,102,241,0.15), rgba(168,85,247,0.1));
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
.cb-header-avatar {
  position: relative;
  width: 40px; height: 40px; border-radius: 50%;
  background: linear-gradient(135deg, #0ea5e9, #6366f1);
  display: flex; align-items: center; justify-content: center; font-size: 20px;
  box-shadow: 0 4px 12px rgba(99,102,241,0.4);
  flex-shrink: 0;
}
.cb-online-dot {
  position: absolute; bottom: 1px; right: 1px;
  width: 10px; height: 10px; border-radius: 50%;
  background: #22c55e; border: 2px solid #0d1117;
  animation: cbPulseGreen 2s infinite;
}
@keyframes cbPulseGreen { 0%,100%{box-shadow:0 0 0 0 rgba(34,197,94,0.4);} 50%{box-shadow:0 0 0 4px rgba(34,197,94,0);} }
.cb-header-text { flex: 1; }
.cb-header-name { font-size: 14px; font-weight: 700; color: #f0f9ff; letter-spacing: -0.01em; }
.cb-header-status { display: flex; align-items: center; gap: 5px; font-size: 11px; color: #64748b; margin-top: 1px; }
.cb-status-dot { width: 6px; height: 6px; border-radius: 50%; background: #22c55e; animation: cbPulseGreen 2s infinite; }
.cb-close { background: none; border: none; color: #475569; font-size: 16px; cursor: pointer; padding: 4px; border-radius: 6px; transition: color 0.15s; }
.cb-close:hover { color: #f1f5f9; }

/* ── Messages body ───────────────────────────────────── */
.cb-body {
  flex: 1; overflow-y: auto; padding: 16px 14px;
  display: flex; flex-direction: column; gap: 4px;
  position: relative; z-index: 1;
  scroll-behavior: smooth;
}
.cb-body::-webkit-scrollbar { width: 3px; }
.cb-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 3px; }

.cb-date-pill {
  text-align: center; font-size: 10px; color: #374151;
  background: rgba(255,255,255,0.04); padding: 3px 10px;
  border-radius: 10px; width: fit-content; margin: 0 auto 8px;
  letter-spacing: 0.06em; text-transform: uppercase;
}

.cb-msg-row {
  display: flex; gap: 8px; align-items: flex-end;
  animation: cbMsgIn 0.3s cubic-bezier(0.34,1.2,0.64,1) both;
  margin-bottom: 6px;
}
@keyframes cbMsgIn { from { opacity:0; transform:translateY(10px) scale(0.96); } to { opacity:1; transform:translateY(0) scale(1); } }
.cb-msg-row--user { flex-direction: row-reverse; }

.cb-bot-avatar {
  width: 28px; height: 28px; flex-shrink: 0;
  background: linear-gradient(135deg, #0ea5e9, #6366f1);
  border-radius: 50%; display: flex; align-items: center;
  justify-content: center; font-size: 14px;
  box-shadow: 0 2px 8px rgba(99,102,241,0.3);
}

.cb-bubble-wrap { display: flex; flex-direction: column; gap: 6px; max-width: 82%; }
.cb-msg-row--user .cb-bubble-wrap { align-items: flex-end; }

.cb-bubble {
  padding: 10px 14px; border-radius: 16px; font-size: 13px; line-height: 1.55;
  border-bottom-left-radius: 4px;
  word-break: break-word;
}
.cb-bubble--bot {
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.08);
  color: #e2e8f0;
  backdrop-filter: blur(8px);
}
.cb-bubble--user {
  background: linear-gradient(135deg, #0ea5e9, #6366f1);
  color: white;
  border-bottom-left-radius: 16px;
  border-bottom-right-radius: 4px;
  box-shadow: 0 4px 16px rgba(99,102,241,0.3);
}
.cb-bubble--error {
  background: rgba(244,63,94,0.12) !important;
  border-color: rgba(244,63,94,0.3) !important;
  color: #fda4af !important;
}
.cb-text p { margin: 0 0 2px; }

/* Typing indicator */
.cb-typing {
  display: flex; gap: 5px; align-items: center;
  background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.06);
  padding: 12px 16px; border-radius: 16px; border-bottom-left-radius: 4px;
}
.cb-typing span {
  width: 6px; height: 6px; border-radius: 50%;
  background: #6366f1; animation: cbTyping 1.4s infinite;
}
.cb-typing span:nth-child(2) { animation-delay: 0.2s; }
.cb-typing span:nth-child(3) { animation-delay: 0.4s; }
@keyframes cbTyping { 0%,60%,100%{transform:translateY(0);opacity:0.4;} 30%{transform:translateY(-6px);opacity:1;} }

/* Quick chips */
.cb-quick-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.cb-chip {
  background: rgba(99,102,241,0.12);
  border: 1px solid rgba(99,102,241,0.25);
  color: #a5b4fc; font-size: 12px; font-weight: 500;
  border-radius: 20px; padding: 5px 12px; cursor: pointer;
  transition: all 0.18s; white-space: nowrap;
  font-family: 'DM Sans', sans-serif;
}
.cb-chip:hover { background: rgba(99,102,241,0.25); color: white; transform: translateY(-1px); }

/* ── Suggestions ─────────────────────────────────────── */
.cb-suggestions {
  position: relative; z-index: 1;
  display: flex; flex-wrap: wrap; gap: 6px; padding: 6px 14px 4px;
  border-top: 1px solid rgba(255,255,255,0.04);
}
.cb-suggestion {
  background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
  color: #94a3b8; font-size: 12px; border-radius: 10px;
  padding: 4px 10px; cursor: pointer; transition: all 0.15s;
  font-family: 'DM Sans', sans-serif;
}
.cb-suggestion:hover { background: rgba(99,102,241,0.2); color: white; border-color: rgba(99,102,241,0.4); }

/* ── Input area ──────────────────────────────────────── */
.cb-input-area {
  position: relative; z-index: 1;
  padding: 12px 14px 14px;
  border-top: 1px solid rgba(255,255,255,0.06);
  background: rgba(0,0,0,0.2);
}
.cb-input-row { display: flex; gap: 8px; align-items: center; }
.cb-input {
  flex: 1;
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 12px; padding: 10px 14px;
  color: #f1f5f9; font-size: 13px; outline: none;
  font-family: 'DM Sans', sans-serif;
  transition: border-color 0.2s, box-shadow 0.2s;
  backdrop-filter: blur(8px);
}
.cb-input::placeholder { color: #374151; }
.cb-input:focus {
  border-color: rgba(99,102,241,0.5);
  box-shadow: 0 0 0 3px rgba(99,102,241,0.12);
}
.cb-input:disabled { opacity: 0.5; }
.cb-send {
  width: 40px; height: 40px; border-radius: 12px; flex-shrink: 0;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: white; border: none; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 4px 12px rgba(99,102,241,0.4);
  transition: all 0.2s;
}
.cb-send:hover:not(:disabled) { transform: scale(1.08) rotate(-5deg); box-shadow: 0 6px 20px rgba(99,102,241,0.55); }
.cb-send:disabled { opacity: 0.35; cursor: not-allowed; }
.cb-footer-text {
  text-align: center; font-size: 10.5px; color: #4b5563;
  margin-top: 8px; letter-spacing: 0.02em;
}

/* ── Responsive ──────────────────────────────────────── */
@media (max-width: 480px) {
  .cb-panel { width: calc(100vw - 32px); right: -12px; bottom: 74px; height: 80vh; }
}
`;
