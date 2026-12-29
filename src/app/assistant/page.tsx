"use client";

import { useEffect, useRef, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch, AiStatusDto, AiStructuredCard, formatINR } from "@/lib/api";
import {
  Bot,
  Send,
  CheckCircle2,
  Trash2,
  User,
  AlertTriangle,
  RotateCcw,
  Wrench,
  Sparkles,
  XCircle,
} from "lucide-react";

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
  id: string;
  sender: "user" | "ai";
  text: string;
  pendingAction?: PendingAction | null;
  transactions?: TransactionItem[];
  card?: AiStructuredCard | null;
  toolsUsed?: string[];
  followUps?: string[];
  isError?: boolean;
  retryPrompt?: string;
  retryable?: boolean;
}

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  sender: "ai",
  text: "Hi! I'm your AI Expense Assistant. Ask me anything about your spending in plain English — daily totals, category comparisons, trends, financial summaries, or follow-up questions.",
  followUps: [
    "How much did I spend this month?",
    "Compare this month with last month.",
    "Which category has the highest expenses?",
    "Give me my weekly expense summary.",
  ],
};

const STARTER_SUGGESTIONS = [
  "How much did I spend this month?",
  "Compare this month with last month.",
  "Which category has the highest expenses?",
  "Give me my weekly expense summary.",
  "What are my top five expenses this month?",
  "Compare my food expenses over the last three months.",
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<AiStatusDto | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    apiFetch<AiStatusDto>("/api/ai/status").then(setStatus).catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleClear = () => {
    setMessages([INITIAL_MESSAGE]);
  };

  const buildHistoryPayload = (msgs: ChatMessage[]) =>
    msgs
      .filter((m) => m.id !== "welcome" && !m.isError)
      .slice(-12)
      .map((m) => ({
        role: m.sender === "user" ? "user" : "assistant",
        content: m.text,
      }));

  const sendMessage = async (
    text: string,
    confirmAction = false,
    pendingAction: PendingAction | null = null,
    fromRetry = false
  ) => {
    const clean = text.trim();
    if ((!clean && !confirmAction) || loading) return;

    const historySnapshot = buildHistoryPayload(messages);

    if (!confirmAction && !fromRetry) {
      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-u`, sender: "user", text: clean },
      ]);
      setInput("");
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);

    try {
      const res = await apiFetch<{
        reply: string;
        requiresConfirmation: boolean;
        pendingAction: PendingAction | null;
        data?: unknown;
        isError?: boolean;
        retryable?: boolean;
        aiConfigured?: boolean;
        provider?: string;
        model?: string;
        toolsUsed?: string[];
        followUpSuggestions?: string[];
        card?: AiStructuredCard | null;
      }>("/api/ai/chat", {
        method: "POST",
        signal: controller.signal,
        body: JSON.stringify({
          message: clean,
          confirmAction,
          pendingAction,
          history: confirmAction ? [] : historySnapshot,
        }),
      });

      const txList =
        Array.isArray(res.data) &&
        res.data.length > 0 &&
        typeof (res.data[0] as TransactionItem).date === "string"
          ? (res.data as TransactionItem[])
          : undefined;

      if (res.aiConfigured === false) {
        setStatus((prev) =>
          prev ? { ...prev, configured: false, message: res.reply } : prev
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-a`,
          sender: "ai",
          text: res.reply,
          pendingAction: res.requiresConfirmation ? res.pendingAction : null,
          transactions: txList,
          card: res.card ?? null,
          toolsUsed: res.toolsUsed ?? [],
          followUps: res.followUpSuggestions ?? [],
          isError: Boolean(res.isError),
          retryable: Boolean(res.retryable),
          retryPrompt: res.isError ? clean : undefined,
        },
      ]);
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === "AbortError";
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-e`,
          sender: "ai",
          text: isAbort
            ? "The AI model timed out while responding. Please try again."
            : err instanceof Error
            ? err.message
            : "Unable to reach the AI assistant right now.",
          isError: true,
          retryable: true,
          retryPrompt: clean,
        },
      ]);
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  const dismissPending = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, pendingAction: null } : m))
    );
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Bot className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              AI Expense Assistant
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Natural-language finance assistant grounded directly in your database via secure tools
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {status && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${
                  status.configured
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300"
                    : "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-300"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {status.configured ? `${status.provider} • ${status.model}` : "LLM Not Configured"}
              </span>
            )}
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Trash2 className="w-3.5 h-3.5" />
              New Chat
            </button>
          </div>
        </div>

        {/* Honest unconfigured LLM notice */}
        {status && !status.configured && (
          <div className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-4 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1">
              <div className="font-semibold">Genuine LLM Provider Not Yet Configured</div>
              <p className="text-xs leading-relaxed opacity-90">
                To keep financial answers honest, MyExpenses never replaces AI responses with fake hardcoded templates.
                Set <code className="px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20">AI_PROVIDER</code>,{" "}
                <code className="px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20">AI_API_KEY</code>, and{" "}
                <code className="px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20">AI_MODEL</code> in your backend
                environment variables (or <code className="px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20">OLLAMA_BASE_URL</code> for local Ollama).
              </p>
            </div>
          </div>
        )}

        {/* Starter Prompts */}
        <div className="flex flex-wrap gap-1.5">
          {STARTER_SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={loading}
              onClick={() => sendMessage(s)}
              className="text-xs px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 text-slate-700 dark:text-slate-300 transition disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>

        {/* Chat Container */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col h-[560px]">
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex items-end gap-2.5 ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.sender === "ai" && (
                  <div className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm space-y-3 ${
                    m.sender === "user"
                      ? "bg-indigo-600 text-white rounded-br-sm"
                      : m.isError
                      ? "bg-rose-50 dark:bg-rose-500/10 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-500/30 rounded-bl-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm"
                  }`}
                >
                  <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>

                  {/* Tool Transparency Pills */}
                  {m.toolsUsed && m.toolsUsed.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {m.toolsUsed.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                        >
                          <Wrench className="w-2.5 h-2.5 text-indigo-500" />
                          {t}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Structured Financial Card */}
                  {m.card && (
                    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {m.card.title}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {m.card.metrics.map((met) => (
                          <div
                            key={met.label}
                            className="rounded-lg bg-slate-50 dark:bg-slate-800/80 px-2.5 py-2"
                          >
                            <div className="text-[10px] text-slate-500 dark:text-slate-400">{met.label}</div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                              {met.value}
                            </div>
                            {met.subtext && (
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">{met.subtext}</div>
                            )}
                          </div>
                        ))}
                      </div>
                      {m.card.rows && m.card.rows.length > 0 && (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-1">
                          {m.card.rows.map((row, idx) => {
                            const cat = String(row.category ?? "Other");
                            const amt = Number(row.totalAmount ?? 0);
                            const pct = Number(row.percentage ?? 0);
                            return (
                              <div key={`${cat}-${idx}`} className="flex items-center justify-between py-1.5 text-xs">
                                <span className="font-medium text-slate-700 dark:text-slate-200">{cat}</span>
                                <span className="tabular-nums text-slate-900 dark:text-white font-semibold">
                                  {formatINR(amt)} <span className="text-slate-400 font-normal">({pct}%)</span>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Transaction Rows */}
                  {m.transactions && m.transactions.length > 0 && (
                    <div className="space-y-1.5 border-t border-slate-200/70 dark:border-slate-700 pt-2">
                      {m.transactions.slice(0, 8).map((t, tIdx) => (
                        <div
                          key={t.expenseId ?? tIdx}
                          className="flex items-center justify-between gap-3 text-xs bg-white dark:bg-slate-900 rounded-xl px-3 py-2 border border-slate-200/70 dark:border-slate-700"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-800 dark:text-slate-100">{t.category}</span>
                            {t.description && (
                              <span className="text-slate-500 dark:text-slate-400"> • {t.description}</span>
                            )}
                            <div className="text-[11px] text-slate-400 tabular-nums">{t.date}</div>
                          </div>
                          <span className="font-bold text-slate-900 dark:text-white shrink-0 tabular-nums">
                            {formatINR(Number(t.amount ?? 0))}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Confirmation Card */}
                  {m.pendingAction && (
                    <div className="rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-500/40 p-3 space-y-2">
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        Confirm action: {m.pendingAction.actionType === "AddExpense" ? "Save Expense" : "Create Category"}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        {m.pendingAction.actionType === "AddExpense"
                          ? `${m.pendingAction.categoryName} • ${formatINR(Number(m.pendingAction.amount ?? 0))} • ${m.pendingAction.expenseDate?.slice(0, 10) ?? ""}`
                          : `Category name: ${m.pendingAction.categoryName}`}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const pa = m.pendingAction!;
                            dismissPending(m.id);
                            sendMessage("Confirm", true, pa);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => dismissPending(m.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Retry Button on Error */}
                  {m.isError && m.retryable && m.retryPrompt && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => sendMessage(m.retryPrompt!, false, null, true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Retry
                    </button>
                  )}

                  {/* Follow-up Suggestions */}
                  {m.sender === "ai" && !m.isError && m.followUps && m.followUps.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {m.followUps.map((f) => (
                        <button
                          key={f}
                          type="button"
                          disabled={loading}
                          onClick={() => sendMessage(f)}
                          className="text-[11px] px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-300 hover:border-indigo-400 transition"
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {m.sender === "user" && (
                  <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-end gap-2.5 justify-start">
                <div className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl px-4 py-2.5 text-xs flex items-center gap-2">
                  <span className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:300ms]" />
                  </span>
                  Thinking &amp; querying your expense tools...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-800 flex gap-2"
          >
            <input
              type="text"
              value={input}
              disabled={loading}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about today, this month, comparisons, or follow-ups..."
              className="flex-1 h-11 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="h-11 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 text-sm font-semibold disabled:opacity-50 transition"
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
