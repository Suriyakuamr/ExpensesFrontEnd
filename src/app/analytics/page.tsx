"use client";

import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import ExpensePieChart from "@/components/ExpensePieChart";
import { apiFetch, CategoryDto, ExpenseDto } from "@/lib/api";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from "recharts";

interface CategoryAnalytics {
  category: CategoryDto;
  totalSpending: number;
  transactionCount: number;
  dailyBreakdown: { date: string; total: number; count: number }[];
  monthlyBreakdown: { month: number; monthName: string; total: number; count: number }[];
  yearlyBreakdown: Record<string, number>;
  expenses: ExpenseDto[];
}

export default function AnalyticsPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [selectedId, setSelectedId] = useState<number>(0);
  const [year, setYear] = useState<number>(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);
  const [analytics, setAnalytics] = useState<CategoryAnalytics | null>(null);

  const loadCategories = useCallback(async () => {
    const cats = await apiFetch<CategoryDto[]>("/api/categories?includeInactive=true");
    setCategories(cats);
    if (cats.length > 0 && selectedId === 0) setSelectedId(cats[0].categoryId);
  }, [selectedId]);

  useEffect(() => {
    loadCategories().catch(console.error);
  }, [loadCategories]);

  useEffect(() => {
    if (!selectedId) return;
    apiFetch<CategoryAnalytics>(`/api/dashboard/category/${selectedId}?year=${year}`)
      .then(setAnalytics)
      .catch(console.error);
  }, [selectedId, year]);

  const yearlyComparisonData = analytics
    ? Object.entries(analytics.yearlyBreakdown).map(([yr, total]) => ({ year: yr, total }))
    : [];

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Category Analytics</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Deep dive into spending by category across days, months, and years</p>
          </div>
          <div className="flex gap-2">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(Number(e.target.value))}
              className="h-10 border border-slate-200 dark:border-slate-700 rounded-xl px-3 text-sm bg-white dark:bg-slate-900"
            >
              {categories.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                  {c.categoryName}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="h-10 w-24 border border-slate-200 dark:border-slate-700 rounded-xl px-3 text-sm bg-white dark:bg-slate-900 tabular-nums"
            />
          </div>
        </div>

        {/* All Categories Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ExpensePieChart />

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs overflow-y-auto max-h-80">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-3">Category Totals</h2>
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 text-left">Category</th>
                  <th className="py-2 text-right">Txns</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {categories.map((c) => (
                  <tr
                    key={c.categoryId}
                    onClick={() => setSelectedId(c.categoryId)}
                    className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                      c.categoryId === selectedId ? "bg-indigo-50/70 dark:bg-indigo-500/15 font-semibold" : ""
                    }`}
                  >
                    <td className="py-2">{c.categoryName}</td>
                    <td className="py-2 text-right text-slate-500 dark:text-slate-400 tabular-nums">{c.transactionCount}</td>
                    <td className="py-2 text-right tabular-nums">₹{c.totalSpent.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {analytics && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400 uppercase">Selected Category</div>
                <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">{analytics.category.categoryName}</div>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400 uppercase">Total Spending</div>
                <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-1 tabular-nums">
                  ₹{analytics.totalSpending.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400 uppercase">Transactions</div>
                <div className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{analytics.transactionCount}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Monthly Breakdown ({year})</h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.monthlyBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="monthName" fontSize={12} stroke="#94a3b8" />
                      <YAxis fontSize={12} stroke="#94a3b8" />
                      <Tooltip formatter={(val) => `₹${Number(val ?? 0).toLocaleString("en-IN")}`} />
                      <Bar dataKey="total" fill={analytics.category.color || "#6366f1"} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Daily Trend &amp; Yearly Comparison</h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analytics.dailyBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="date" fontSize={11} stroke="#94a3b8" />
                      <YAxis fontSize={12} stroke="#94a3b8" />
                      <Tooltip formatter={(val) => `₹${Number(val ?? 0).toLocaleString("en-IN")}`} />
                      <Line type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                {yearlyComparisonData.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
                    {yearlyComparisonData.map((y) => (
                      <span key={y.year} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-medium tabular-nums">
                        {y.year}: ₹{y.total.toLocaleString("en-IN")}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
