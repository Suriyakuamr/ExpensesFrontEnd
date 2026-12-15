"use client";

import { useEffect, useRef, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";
import { Bot, Send, CheckCircle2, Trash2, User } from "lucide-react";

interface PendingAction {
  actionType: string;
  amount?: number | null;
  categoryName?: string | null;
  categoryId?: number | null;
  expenseDate?: string | null;
  description?: string | null;
  paymentMethod?: string | null;
}

interface TransactionItem {
  expenseId?: number;
  category?: string;
  amount?: number;
  description?: string;
  paymentMethod?: string;
  date?: string;
}

interface ChatMessage {
  sender: "user" | "ai";
  text: string;
  pendingAction?: PendingAction | null;
  transactions?: TransactionItem[];
  isError?: boolean;
}

const INITIAL_MESSAGE: ChatMessage = {
  sender: "ai",
  text: "Hi! Ask me about today's spending, monthly totals, top categories, recent transactions, or tell me an expense to record.",
};

const SUGGESTIONS = [
  "How much did I spend today?",
  "What is my total expense this month?",
  "What is my highest spending category?",
  "Show my latest 5 transactions",
  "Summary last 2 weeks expenses",
  "Compare this month with last month",
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleClear = () => {
    setMessages([INITIAL_MESSAGE]);
  };

  const sendMessage = async (text: string, confirmAction = false, pendingAction: PendingAction | null = null) => {
    if ((!text.trim() && !confirmAction) || loading) return;
    if (!confirmAction) {
      setMessages((prev) => [...prev, { sender: "user", text: text.trim() }]);
      setInput("");
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      const res = await apiFetch<{
        reply: string;
        requiresConfirmation: boolean;
        pendingAction: PendingAction | null;
        data?: unknown;
      }>("/api/ai/chat", {
        method: "POST",
        signal: controller.signal,
        body: JSON.stringify({
          message: text.trim(),
          confirmAction,
          pendingAction,
        }),
      });

      const txList =
        Array.isArray(res.data) && res.data.length > 0 && typeof (res.data[0] as TransactionItem).date === "string"
          ? (res.data as TransactionItem[])
          : undefined;

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: res.reply,
          pendingAction: res.requiresConfirmation ? res.pendingAction : null,
          transactions: txList,
        },
      ]);
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === "AbortError";
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: isAbort
            ? "The request timed out. Please try again."
            : "Sorry, I couldn't process that right now. Please try again.",
          isError: true,
        },
      ]);
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Bot className="w-6 h-6 text-indigo-600" />
              AI Expense Assistant
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Answers are calculated directly from your recorded expenses
            </p>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={loading}
              onClick={() => sendMessage(s)}
              className="text-xs px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-indigo-400 text-slate-700 transition disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3 sm:p-4 h-[480px] flex flex-col justify-between">
          <div className="overflow-y-auto space-y-3 pr-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex items-end gap-2 ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.sender === "ai" && (
                  <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm space-y-2 ${
                    m.sender === "user"
                      ? "bg-indigo-600 text-white"
                      : m.isError
                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                      : "bg-slate-100 text-slate-800"
                  }`}
                >
                  <p className="leading-relaxed">{m.text}</p>

                  {m.transactions && m.transactions.length > 0 && (
                    <div className="mt-2 space-y-1.5 border-t border-slate-200/80 pt-2">
                      {m.transactions.map((t, tIdx) => (
                        <div
                          key={t.expenseId ?? tIdx}
                          className="flex items-center justify-between gap-3 text-xs bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/70"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-800">{t.category}</span>
                            {t.description && (
                              <span className="text-slate-500"> • {t.description}</span>
                            )}
                            <div className="text-[11px] text-slate-400">{t.date}</div>
                          </div>
                          <span className="font-bold text-slate-900 shrink-0">
                            ₹{Number(t.amount ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {m.pendingAction && (
                    <button
                      type="button"
                      onClick={() => sendMessage("Confirm", true, m.pendingAction)}
                      className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Confirm &amp; Execute
                    </button>
                  )}
                </div>

                {m.sender === "user" && (
                  <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-end gap-2 justify-start">
                <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-slate-100 text-slate-500 rounded-2xl px-4 py-2.5 text-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:150ms]" />
                  <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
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
              disabled={loading}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your expenses..."
              className="flex-1 h-11 border border-slate-300 rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-50"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="h-11 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 text-sm font-semibold disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
