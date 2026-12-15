"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { RefreshCw, PieChart as PieIcon } from "lucide-react";

export type PiePeriod = "today" | "week" | "month" | "year" | "custom";

export interface PieCategoryItem {
  categoryId: number;
  categoryName: string;
  icon: string;
  color: string;
  total: number;
  count: number;
  percentage: number;
}

export interface PieChartResponse {
  period: string;
  periodLabel: string;
  totalAmount: number;
  transactionCount: number;
  categories: PieCategoryItem[];
}

const PERIOD_TABS: { key: PiePeriod; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
  { key: "year", label: "This Year" },
  { key: "custom", label: "Custom" },
];

export default function ExpensePieChart({ refreshKey = 0 }: { refreshKey?: number }) {
  const [period, setPeriod] = useState<PiePeriod>("month");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [data, setData] = useState<PieChartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPie = useCallback(async () => {
    if (period === "custom" && (!customStart || !customEnd)) return;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ period });
      if (period === "custom") {
        params.set("startDate", customStart);
        params.set("endDate", customEnd);
      }
      const res = await apiFetch<PieChartResponse>(`/api/dashboard/pie?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load expense breakdown");
    } finally {
      setLoading(false);
    }
  }, [period, customStart, customEnd]);

  useEffect(() => {
    if (period !== "custom") {
      fetchPie();
    }
  }, [period, refreshKey, fetchPie]);

  const categories = data?.categories ?? [];
  const totalAmount = data?.totalAmount ?? 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Spending by Category</h2>
            <p className="text-xs text-slate-500">
              {data?.periodLabel || "Category breakdown"} {data ? `• ${data.transactionCount} txn(s)` : ""}
            </p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {PERIOD_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setPeriod(t.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                period === t.key
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {period === "custom" && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={fetchPie}
              disabled={!customStart || !customEnd}
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium disabled:opacity-40"
            >
              Apply
            </button>
          </div>
        )}
      </div>

      {/* Body */}
      {loading ? (
        <div className="h-64 flex items-center justify-center text-sm text-slate-400">
          Loading chart...
        </div>
      ) : error ? (
        <div className="h-64 flex flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-rose-600">{error}</p>
          <button
            type="button"
            onClick={fetchPie}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      ) : categories.length === 0 || totalAmount <= 0 ? (
        <div className="h-64 flex flex-col items-center justify-center gap-2 text-slate-400">
          <PieIcon className="w-8 h-8 text-slate-300" />
          <p className="text-sm">No expenses recorded for this period.</p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          {/* Doughnut Chart with Center Total */}
          <div className="relative h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categories}
                  dataKey="total"
                  nameKey="categoryName"
                  cx="50%"
                  cy="50%"
                  innerRadius="58%"
                  outerRadius="86%"
                  paddingAngle={categories.length > 1 ? 2 : 0}
                  stroke="none"
                >
                  {categories.map((c) => (
                    <Cell key={c.categoryId} fill={c.color || "#6366f1"} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val, _name, item) => {
                    const num = Number(val ?? 0);
                    const pct = (item?.payload as PieCategoryItem | undefined)?.percentage ?? 0;
                    return [`₹${num.toLocaleString("en-IN", { minimumFractionDigits: 2 })} (${pct}%)`, "Amount"];
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
                Total
              </span>
              <span className="text-base sm:text-lg font-bold text-slate-900">
                ₹{totalAmount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
              </span>
            </div>
          </div>

          {/* Clean Category Legend */}
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {categories.map((c) => (
              <div key={c.categoryId} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.color || "#6366f1" }}
                    />
                    <span className="font-medium text-slate-800 truncate">{c.categoryName}</span>
                  </div>
                  <div className="shrink-0 text-right font-semibold text-slate-900">
                    ₹{c.total.toLocaleString("en-IN")}{" "}
                    <span className="text-slate-400 font-normal">({c.percentage}%)</span>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(2, c.percentage))}%`,
                      backgroundColor: c.color || "#6366f1",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
