"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import ExpensePieChart from "@/components/ExpensePieChart";
import {
  apiFetch,
  CategoryDto,
  DashboardOverviewDto,
  formatINR,
  todayIso,
} from "@/lib/api";
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Wallet,
  CalendarDays,
  CalendarRange,
  Activity,
  ArrowRight,
  X,
  FileBarChart2,
  Bot,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

interface WeeklySummary {
  totalAmount: number;
  transactionCount: number;
  dailyBreakdown: { date: string; total: number; count: number }[];
}

interface YearlySummary {
  year: number;
  totalAmount: number;
  monthlyBreakdown: { month: number; monthName: string; total: number; count: number }[];
}

export default function DashboardPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [overview, setOverview] = useState<DashboardOverviewDto | null>(null);
  const [weekly, setWeekly] = useState<WeeklySummary | null>(null);
  const [yearly, setYearly] = useState<YearlySummary | null>(null);
  const [trendMode, setTrendMode] = useState<"monthly" | "weekly">("monthly");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Quick Add modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [catId, setCatId] = useState<number>(0);
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [description, setDescription] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    setExpenseDate(todayIso());
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [cats, ov, w, y] = await Promise.all([
        apiFetch<CategoryDto[]>("/api/categories?includeInactive=false"),
        apiFetch<DashboardOverviewDto>("/api/dashboard/overview"),
        apiFetch<WeeklySummary>("/api/dashboard/weekly"),
        apiFetch<YearlySummary>("/api/dashboard/yearly"),
      ]);
      setCategories(cats);
      if (cats.length > 0 && catId === 0) setCatId(cats[0].categoryId);
      setOverview(ov);
      setWeekly(w);
      setYearly(y);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [catId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catId || !amount) return;
    setSaving(true);
    setSaveError("");
    try {
      await apiFetch("/api/expenses", {
        method: "POST",
        body: JSON.stringify({
          categoryId: catId,
          amount: parseFloat(amount),
          expenseDate: expenseDate || todayIso(),
          description,
          paymentMethod,
        }),
      });
      setAmount("");
      setDescription("");
      setModalOpen(false);
      setRefreshKey((k) => k + 1);
      await loadData();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save expense");
    } finally {
      setSaving(false);
    }
  };

  const monthDelta = (overview?.monthTotal ?? 0) - (overview?.previousMonthTotal ?? 0);
  const isMonthUp = monthDelta >= 0;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Dashboard</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Live overview of your personal spending and financial trends
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/reports"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              <FileBarChart2 className="w-4 h-4 text-emerald-600" />
              Export Report
            </Link>
            <Link
              href="/assistant"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              <Bot className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Ask AI
            </Link>
            <button
              type="button"
              onClick={() => {
                setSaveError("");
                setExpenseDate(todayIso());
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              Quick Add Expense
            </button>
          </div>
        </div>

        {loadError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-sm">
            {loadError}
          </div>
        )}

        {/* 4 Primary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="Total Expenses"
            value={loading ? "—" : formatINR(overview?.totalAllTime ?? 0)}
            subtitle={`${overview?.totalTransactionsAllTime ?? 0} total transaction(s)`}
            icon={Wallet}
            iconColor="text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/15"
          />
          <KpiCard
            title="Today's Expenses"
            value={loading ? "—" : formatINR(overview?.todayTotal ?? 0)}
            subtitle={
              overview?.todayHighest
                ? `${overview.todayCount} txn(s) • Top: ${overview.todayHighest.categoryName}`
                : `${overview?.todayCount ?? 0} transaction(s) today`
            }
            icon={CalendarDays}
            iconColor="text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/15"
          />
          <KpiCard
            title="Monthly Expenses"
            value={loading ? "—" : formatINR(overview?.monthTotal ?? 0)}
            subtitle={
              overview?.monthTopCategory
                ? `Top: ${overview.monthTopCategory.categoryName} (${formatINR(overview.monthTopCategory.total, 0)})`
                : "No spending this month"
            }
            badge={
              overview
                ? {
                    text: `${isMonthUp ? "+" : ""}${overview.monthChangePercentage}% vs last mo`,
                    positive: !isMonthUp,
                  }
                : undefined
            }
            icon={CalendarRange}
            iconColor="text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15"
          />
          <KpiCard
            title="Average Daily Expense"
            value={loading ? "—" : formatINR(overview?.averageDailyThisMonth ?? 0)}
            subtitle={`This week: ${formatINR(overview?.weekTotal ?? 0, 0)} (${overview?.weekCount ?? 0} txns)`}
            icon={Activity}
            iconColor="text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/15"
          />
        </div>

        {/* Monthly Comparison Strip */}
        {overview && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800">
            <div className="sm:pr-4">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Monthly Comparison</div>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatINR(overview.monthTotal)}
                </span>
                <span className="text-xs text-slate-400">vs {formatINR(overview.previousMonthTotal)}</span>
              </div>
            </div>
            <div className="pt-3 sm:pt-0 sm:px-4">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Net Difference</div>
              <div
                className={`mt-1 flex items-center gap-1.5 text-base font-bold tabular-nums ${
                  isMonthUp ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {isMonthUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                {isMonthUp ? "+" : ""}
                {formatINR(monthDelta)} ({isMonthUp ? "+" : ""}
                {overview.monthChangePercentage}%)
              </div>
            </div>
            <div className="pt-3 sm:pt-0 sm:pl-4">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Year-to-Date ({overview.year})</div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatINR(overview.yearTotal)}
                </span>
                {overview.yearHighestMonth && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Peak: {overview.yearHighestMonth.monthName}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Expense Trend Chart */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Expense Trend</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {trendMode === "monthly"
                    ? `Monthly totals for ${yearly?.year ?? new Date().getFullYear()}`
                    : "Daily spending for the current week"}
                </p>
              </div>
              <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setTrendMode("monthly")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                    trendMode === "monthly"
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setTrendMode("weekly")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                    trendMode === "weekly"
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  Weekly
                </button>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                {trendMode === "monthly" ? (
                  <BarChart data={yearly?.monthlyBreakdown ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="monthName" fontSize={11} stroke="#94a3b8" />
                    <YAxis fontSize={11} stroke="#94a3b8" />
                    <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
                    <Bar dataKey="total" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                ) : (
                  <AreaChart data={weekly?.dailyBreakdown ?? []}>
                    <defs>
                      <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="date" fontSize={11} stroke="#94a3b8" tickFormatter={(d: string) => d.slice(5)} />
                    <YAxis fontSize={11} stroke="#94a3b8" />
                    <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
                    <Area type="monotone" dataKey="total" stroke="#10b981" strokeWidth={2.5} fill="url(#trendGrad)" />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Donut Chart */}
          <ExpensePieChart refreshKey={refreshKey} />
        </div>

        {/* Recent Transactions */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recent Transactions</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Your latest recorded expenses</p>
            </div>
            <Link
              href="/expenses"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!overview || overview.recentTransactions.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400 dark:text-slate-500">
              No transactions yet. Click &ldquo;Quick Add Expense&rdquo; to record your first entry.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-3">Date</th>
                    <th className="py-2.5 pr-3">Description</th>
                    <th className="py-2.5 pr-3">Category</th>
                    <th className="py-2.5 pr-3">Method</th>
                    <th className="py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {overview.recentTransactions.map((tx) => (
                    <tr key={tx.expenseId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3 pr-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {tx.expenseDate.slice(0, 10)}
                      </td>
                      <td className="py-3 pr-3 font-medium text-slate-800 dark:text-slate-200 max-w-[240px] truncate">
                        {tx.description || tx.categoryName}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium text-white"
                          style={{ backgroundColor: tx.categoryColor || "#4f46e5" }}
                        >
                          {tx.categoryName}
                        </span>
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {tx.paymentMethod}
                      </td>
                      <td className="py-3 text-right font-semibold text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                        {formatINR(tx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Quick Add Expense Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleQuickAdd}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Quick Add Expense</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {saveError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs">
                {saveError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Category</label>
                <select
                  value={catId}
                  onChange={(e) => setCatId(Number(e.target.value))}
                  className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.categoryId} value={c.categoryId}>
                      {c.categoryName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Petrol tank fill, Dinner with friends"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="NetBanking">NetBanking</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Expense"}
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor,
  badge,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  badge?: { text: string; positive: boolean };
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</span>
        <span className={`p-2 rounded-xl shrink-0 ${iconColor}`}>
          <Icon className="w-4 h-4" />
        </span>
      </div>
      <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
        {value}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</span>
        {badge && (
          <span
            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${
              badge.positive
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
            }`}
          >
            {badge.text}
          </span>
        )}
      </div>
    </div>
  );
}
