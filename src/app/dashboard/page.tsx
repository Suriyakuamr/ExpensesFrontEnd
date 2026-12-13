"use client";

import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch, CategoryDto, ExpenseDto } from "@/lib/api";
import {
  PlusCircle,
  TrendingUp,
  TrendingDown,
  Calendar,
  IndianRupee,
  Layers,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";

interface CategoryTotal {
  categoryId: number;
  categoryName: string;
  icon: string;
  color: string;
  total: number;
  count: number;
}

interface TodaySummary {
  totalAmount: number;
  transactionCount: number;
  highestExpense: ExpenseDto | null;
  categoryBreakdown: CategoryTotal[];
}

interface WeeklySummary {
  totalAmount: number;
  transactionCount: number;
  weekStart: string;
  weekEnd: string;
  dailyBreakdown: { date: string; total: number; count: number }[];
  categoryBreakdown: CategoryTotal[];
}

interface MonthlySummary {
  year: number;
  month: number;
  totalAmount: number;
  previousMonthTotal: number;
  changePercentage: number;
  highestSpendingCategory: CategoryTotal | null;
  categoryBreakdown: CategoryTotal[];
  dailyBreakdown: { date: string; total: number; count: number }[];
}

interface YearlySummary {
  year: number;
  totalAmount: number;
  highestSpendingMonth: { month: number; monthName: string; total: number; count: number } | null;
  monthlyBreakdown: { month: number; monthName: string; total: number; count: number }[];
  categoryBreakdown: CategoryTotal[];
}

export default function DashboardPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [today, setToday] = useState<TodaySummary | null>(null);
  const [weekly, setWeekly] = useState<WeeklySummary | null>(null);
  const [monthly, setMonthly] = useState<MonthlySummary | null>(null);
  const [yearly, setYearly] = useState<YearlySummary | null>(null);

  // Quick add form
  const [catId, setCatId] = useState<number>(0);
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState("2026-12-13");

  useEffect(() => {
    setExpenseDate(new Date().toISOString().slice(0, 10));
  }, []);
  const [description, setDescription] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  // Custom date range
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");
  const [rangeResult, setRangeResult] = useState<{ totalAmount: number; transactionCount: number } | null>(null);

  const loadData = useCallback(async () => {
    const [cats, t, w, m, y] = await Promise.all([
      apiFetch<CategoryDto[]>("/api/categories?includeInactive=false"),
      apiFetch<TodaySummary>("/api/dashboard/today"),
      apiFetch<WeeklySummary>("/api/dashboard/weekly"),
      apiFetch<MonthlySummary>("/api/dashboard/monthly"),
      apiFetch<YearlySummary>("/api/dashboard/yearly"),
    ]);
    setCategories(cats);
    if (cats.length > 0 && catId === 0) setCatId(cats[0].categoryId);
    setToday(t);
    setWeekly(w);
    setMonthly(m);
    setYearly(y);
  }, [catId]);

  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    loadData().catch((err) => {
      console.error(err);
      setLoadError(err instanceof Error ? err.message : "Failed to load dashboard data");
    });
  }, [loadData]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catId) {
      setMsg("Please select or create a category first.");
      return;
    }
    if (!amount) return;
    setSaving(true);
    setMsg("");
    try {
      await apiFetch("/api/expenses", {
        method: "POST",
        body: JSON.stringify({
          categoryId: catId,
          amount: parseFloat(amount),
          expenseDate,
          description,
          paymentMethod,
        }),
      });
      setAmount("");
      setDescription("");
      setMsg("Expense saved!");
      await loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleRangeFilter = async () => {
    if (!rangeStart || !rangeEnd) return;
    const res = await apiFetch<{ totalAmount: number; transactionCount: number }>(
      `/api/dashboard/range?startDate=${rangeStart}&endDate=${rangeEnd}`
    );
    setRangeResult(res);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Expense Dashboard</h1>
            <p className="text-sm text-slate-500">Live financial summaries from your recorded transactions</p>
          </div>
        </div>

        {loadError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {loadError}
          </div>
        )}

        {/* Quick Add Expense */}
        <form
          onSubmit={handleQuickAdd}
          className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 shadow-sm"
        >
          <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-slate-800">
            <PlusCircle className="w-4 h-4 text-indigo-600" />
            Quick Add Expense
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div>
              <label className="block md:hidden text-xs font-medium text-slate-500 mb-1">Category</label>
              <select
                value={catId}
                onChange={(e) => setCatId(Number(e.target.value))}
                className="w-full h-11 md:h-10 border border-slate-300 rounded-xl px-3 text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {c.categoryName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block md:hidden text-xs font-medium text-slate-500 mb-1">Amount (₹)</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                required
                placeholder="Amount (₹)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full h-11 md:h-10 border border-slate-300 rounded-xl px-3 text-sm"
              />
            </div>
            <div>
              <label className="block md:hidden text-xs font-medium text-slate-500 mb-1">Date</label>
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full h-11 md:h-10 border border-slate-300 rounded-xl px-3 text-sm"
              />
            </div>
            <div>
              <label className="block md:hidden text-xs font-medium text-slate-500 mb-1">Description</label>
              <input
                type="text"
                placeholder="Description (e.g. Bike fuel)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full h-11 md:h-10 border border-slate-300 rounded-xl px-3 text-sm"
              />
            </div>
            <div>
              <label className="block md:hidden text-xs font-medium text-slate-500 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full h-11 md:h-10 border border-slate-300 rounded-xl px-3 text-sm bg-white"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="NetBanking">NetBanking</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full h-11 md:h-10 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl px-4 text-sm font-semibold transition disabled:opacity-50"
            >
              {saving ? "Saving..." : "Add Expense"}
            </button>
          </div>
          {msg && <p className="mt-2 text-xs text-emerald-600 font-medium">{msg}</p>}
        </form>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Today */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 uppercase">
              <span>Today&apos;s Expenses</span>
              <IndianRupee className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              ₹{(today?.totalAmount ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              {today?.transactionCount ?? 0} transaction(s)
              {today?.highestExpense && (
                <span className="block text-slate-700 mt-0.5">
                  Highest: ₹{today.highestExpense.amount.toLocaleString("en-IN")} ({today.highestExpense.categoryName})
                </span>
              )}
            </div>
          </div>

          {/* Weekly */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 uppercase">
              <span>This Week</span>
              <Calendar className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              ₹{(weekly?.totalAmount ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              {weekly?.transactionCount ?? 0} transaction(s) this week
            </div>
          </div>

          {/* Monthly */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 uppercase">
              <span>This Month</span>
              {(monthly?.changePercentage ?? 0) >= 0 ? (
                <TrendingUp className="w-4 h-4 text-rose-500" />
              ) : (
                <TrendingDown className="w-4 h-4 text-emerald-500" />
              )}
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              ₹{(monthly?.totalAmount ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              vs last month: {monthly?.changePercentage ?? 0}%
              {monthly?.highestSpendingCategory && (
                <span className="block text-slate-700 mt-0.5">
                  Top: {monthly.highestSpendingCategory.categoryName} (₹
                  {monthly.highestSpendingCategory.total.toLocaleString("en-IN")})
                </span>
              )}
            </div>
          </div>

          {/* Yearly */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 uppercase">
              <span>This Year ({yearly?.year ?? 2026})</span>
              <Layers className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              ₹{(yearly?.totalAmount ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              {yearly?.highestSpendingMonth
                ? `Peak: ${yearly.highestSpendingMonth.monthName} (₹${yearly.highestSpendingMonth.total.toLocaleString("en-IN")})`
                : "No expenses recorded yet"}
            </div>
          </div>
        </div>

        {/* Custom Date Range Filter */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-slate-700">Custom Date Range:</span>
          <input
            type="date"
            value={rangeStart}
            onChange={(e) => setRangeStart(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
          />
          <span className="text-slate-400 text-sm">to</span>
          <input
            type="date"
            value={rangeEnd}
            onChange={(e) => setRangeEnd(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
          />
          <button
            onClick={handleRangeFilter}
            className="px-4 py-1.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
          >
            Calculate
          </button>
          {rangeResult && (
            <span className="text-sm font-semibold text-indigo-700 ml-2">
              Total: ₹{rangeResult.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} (
              {rangeResult.transactionCount} txns)
            </span>
          )}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category Pie Chart */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-800 mb-4">Monthly Spending by Category</h2>
            {monthly && monthly.categoryBreakdown.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={monthly.categoryBreakdown}
                      dataKey="total"
                      nameKey="categoryName"
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      label={({ name, value }) => `${name}: ₹${value}`}
                    >
                      {monthly.categoryBreakdown.map((c) => (
                        <Cell key={c.categoryId} fill={c.color || "#6366f1"} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => `₹${Number(val ?? 0).toLocaleString("en-IN")}`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-72 flex items-center justify-center text-sm text-slate-400">
                No monthly category data yet.
              </div>
            )}
          </div>

          {/* Monthly Bar Chart (Yearly Breakdown) */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-800 mb-4">Monthly Breakdown ({yearly?.year})</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearly?.monthlyBreakdown ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="monthName" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(val) => `₹${Number(val ?? 0).toLocaleString("en-IN")}`} />
                  <Bar dataKey="total" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Daily Spending Line Chart */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm lg:col-span-2">
            <h2 className="text-base font-semibold text-slate-800 mb-4">Weekly Daily Spending Trend</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weekly?.dailyBreakdown ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(val) => `₹${Number(val ?? 0).toLocaleString("en-IN")}`} />
                  <Line type="monotone" dataKey="total" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
