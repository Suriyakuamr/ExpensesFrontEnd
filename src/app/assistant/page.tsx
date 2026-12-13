"use client";

import { useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";
import { Bot, Send, CheckCircle2 } from "lucide-react";

interface PendingAction {
  actionType: string;
  amount?: number | null;
  categoryName?: string | null;
  categoryId?: number | null;
  expenseDate?: string | null;
  description?: string | null;
  paymentMethod?: string | null;
}

interface ChatMessage {
  sender: "user" | "ai";
  text: string;
  pendingAction?: PendingAction | null;
}

const SUGGESTIONS = [
  "I spent ₹400 on petrol today.",
  "How much did I spend on petrol this month?",
  "Show my expenses yesterday.",
  "Compare this month with last month.",
  "Add a new category called Bike Maintenance.",
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: "ai",
      text: "Hi! I'm your AI Expense Assistant. Tell me what you spent, ask for monthly totals, or ask me to add a category.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendMessage = async (text: string, confirmAction = false, pendingAction: PendingAction | null = null) => {
    if (!text.trim() && !confirmAction) return;
    if (!confirmAction) {
      setMessages((prev) => [...prev, { sender: "user", text }]);
      setInput("");
    }
    setLoading(true);
    try {
      const res = await apiFetch<{
        reply: string;
        requiresConfirmation: boolean;
        pendingAction: PendingAction | null;
      }>("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          message: text,
          confirmAction,
          pendingAction,
        }),
      });
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: res.reply,
          pendingAction: res.requiresConfirmation ? res.pendingAction : null,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: "ai", text: err instanceof Error ? err.message : "Error contacting assistant." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Bot className="w-6 h-6 text-indigo-600" />
            AI Expense Assistant
          </h1>
          <p className="text-sm text-slate-500">All totals and actions are executed directly against your database</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => sendMessage(s)}
              className="text-xs px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-indigo-400 text-slate-700 transition"
            >
              {s}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 h-[460px] flex flex-col justify-between">
          <div className="overflow-y-auto space-y-3 pr-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                    m.sender === "user"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-800"
                  }`}
                >
                  <p>{m.text}</p>
                  {m.pendingAction && (
                    <button
                      onClick={() => sendMessage("Confirm", true, m.pendingAction)}
                      className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Confirm &amp; Execute
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex gap-2 pt-3 border-t border-slate-100"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a command (e.g. Today I spent ₹400 on petrol)..."
              className="flex-1 border border-slate-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 text-sm font-semibold disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
