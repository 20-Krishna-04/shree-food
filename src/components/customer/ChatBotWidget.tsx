"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  MessageSquare,
  X,
  Send,
  Phone,
  Mail,
  MessageCircle,
  Sparkles,
  Copy,
  Check,
} from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
}

const QUICK_REPLIES = [
  "Menu & Prices",
  "Is kitchen open?",
  "Track my order",
  "Payment options",
  "Party orders",
  "मेनू दाखवा",
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "welcome-1",
    sender: "bot",
    text: "Namaste! Welcome to **Shree Food (श्री फूड)** 🙏\nAsk me about our menu, prices, kitchen status, payments (UPI/COD), party orders, or paste your Order ID to track it.",
  },
];

export default function ChatBotWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const handleCopyPhone = () => {
    navigator.clipboard?.writeText("9284366544");
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 2000);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  // Hide widget inside admin pages to keep dashboard uncluttered
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const json = await res.json();
      const replyText =
        json?.reply ||
        "Sorry, I couldn't answer that right now. Please call or WhatsApp 9284366544.";

      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: replyText,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: "Connection issue. Please tap Call or WhatsApp below (9284366544) for instant help.",
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  // Render simple **bold** segments safely without dangerouslySetInnerHTML
  const renderFormattedText = (text: string) => {
    return text.split("\n").map((line, lineIdx) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return (
        <span key={lineIdx} className="block min-h-[0.75rem]">
          {parts.map((part, idx) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return (
                <strong key={idx} className="font-bold">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            return <React.Fragment key={idx}>{part}</React.Fragment>;
          })}
        </span>
      );
    });
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-3">
      {/* Chat Drawer */}
      {isOpen && (
        <div
          id="shree-food-chatbot-panel"
          className="w-[calc(100vw-2rem)] sm:w-96 max-h-[75vh] bg-white rounded-3xl border border-orange-200/80 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-navy to-slate-800 text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-primary/20 border border-primary/40 flex items-center justify-center text-orange-300">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm leading-tight">
                  श्री फूड Help Bot
                </h3>
                <p className="text-[11px] text-emerald-300 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  English &amp; मराठी Support
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-cream/40">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                    msg.sender === "user"
                      ? "bg-primary text-white rounded-br-sm"
                      : "bg-white text-navy border border-orange-100 rounded-bl-sm"
                  }`}
                >
                  {renderFormattedText(msg.text)}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="bg-white text-slate-500 border border-orange-100 rounded-2xl rounded-bl-sm px-3.5 py-2 text-xs">
                  Typing...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Replies */}
          <div className="px-3 py-2 bg-white border-t border-orange-100/70 flex gap-1.5 overflow-x-auto">
            {QUICK_REPLIES.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => sendMessage(label)}
                disabled={isSending}
                className="shrink-0 px-2.5 py-1 rounded-full bg-orange-50 hover:bg-orange-100 border border-orange-200/80 text-[11px] font-semibold text-orange-900 transition-colors disabled:opacity-60"
              >
                {label}
              </button>
            ))}
          </div>

          {/* Expandable Phone Contact Bar */}
          {showPhone && (
            <div className="px-3 py-2 bg-orange-50 border-t border-orange-200 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 font-mono font-bold text-navy">
                <Phone className="w-3.5 h-3.5 text-primary" />
                <span>+91 92843 66544</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="px-2 py-1 rounded-lg bg-white border border-orange-200 text-[11px] font-bold text-navy hover:text-primary flex items-center gap-1 transition-colors"
                >
                  {copiedPhone ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span className="text-emerald-600">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <a
                  href="tel:+919284366544"
                  className="px-2.5 py-1 rounded-lg bg-primary hover:bg-primary-hover text-white text-[11px] font-bold transition-colors"
                >
                  Dial
                </a>
              </div>
            </div>
          )}

          {/* One-Tap Helpline Escalation Bar */}
          <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 grid grid-cols-3 gap-1.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setShowPhone((prev) => !prev)}
              className={`flex items-center justify-center gap-1 py-1.5 rounded-xl border transition-colors ${
                showPhone
                  ? "bg-orange-50 border-primary text-primary"
                  : "bg-white border-slate-200 text-navy hover:border-primary hover:text-primary"
              }`}
            >
              <Phone className="w-3 h-3 text-primary" />
              <span>Call</span>
            </button>
            <a
              href="https://wa.me/919284366544?text=Hello%20Shree%20Food,%20I%20need%20help"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
            >
              <MessageCircle className="w-3 h-3" />
              <span>WhatsApp</span>
            </a>
            <a
              href="https://mail.google.com/mail/?view=cm&fs=1&to=shrifood1983@gmail.com&su=Shree%20Food%20Inquiry"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1 py-1.5 rounded-xl bg-white border border-slate-200 text-navy hover:border-primary hover:text-primary transition-colors"
            >
              <Mail className="w-3 h-3 text-primary" />
              <span>Email</span>
            </a>
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in English or मराठी..."
              disabled={isSending}
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="p-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white disabled:opacity-50 transition-colors"
              aria-label="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        id="shree-food-chatbot-toggle"
        className="h-14 px-4 sm:px-5 rounded-full bg-primary hover:bg-primary-hover text-white shadow-xl shadow-orange-500/30 flex items-center gap-2 font-display font-bold text-sm active:scale-95 transition-all"
        aria-label={isOpen ? "Close help chat" : "Open help chat"}
      >
        {isOpen ? (
          <X className="w-5 h-5" />
        ) : (
          <>
            <MessageSquare className="w-5 h-5" />
            <span className="hidden sm:inline">Help &amp; Chat</span>
          </>
        )}
      </button>
    </div>
  );
}
