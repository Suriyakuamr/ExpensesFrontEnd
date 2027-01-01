"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, formatINR, todayIso } from "@/lib/api";
import { ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { RefreshCw, PieChart as PieIcon, ChevronDown, ChevronUp } from "lucide-react";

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
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
  { key: "custom", label: "Custom" },
];

const INITIAL_LEGEND_COUNT = 6;

export default function ExpensePieChart({ refreshKey = 0 }: { refreshKey?: number }) {
  const [period, setPeriod] = useState<PiePeriod>("month");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [data, setData] = useState<PieChartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Interactive selection/hover replaces the colliding popup tooltip
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [showAllLegend, setShowAllLegend] = useState(false);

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
      setSelectedId(null);
      setHoveredId(null);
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

  const handleSelectPeriod = (next: PiePeriod) => {
    setPeriod(next);
    setSelectedId(null);
    setHoveredId(null);
    if (next === "custom" && (!customStart || !customEnd)) {
      const now = new Date();
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      const offset = first.getTimezoneOffset() * 60000;
      setCustomStart(new Date(first.getTime() - offset).toISOString().slice(0, 10));
      setCustomEnd(todayIso());
    }
  };

  const categories = data?.categories ?? [];
  const totalAmount = data?.totalAmount ?? 0;
  const activeId = hoveredId ?? selectedId;
  const activeCategory = activeId != null
    ? categories.find((c) => c.categoryId === activeId) ?? null
    : null;

  const visibleLegend = showAllLegend ? categories : categories.slice(0, INITIAL_LEGEND_COUNT);
  const hiddenCount = Math.max(0, categories.length - INITIAL_LEGEND_COUNT);

  const toggleCategory = (categoryId: number) => {
    setSelectedId((prev) => (prev === categoryId ? null : categoryId));
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
      {/* Header & Period Tabs */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white leading-tight">
              Spending by Category
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {data?.periodLabel || "Category breakdown"}
              {data ? ` • ${data.transactionCount} txn(s)` : ""}
            </p>
          </div>
          <div className="grid grid-cols-5 sm:flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-full sm:w-auto shrink-0">
            {PERIOD_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => handleSelectPeriod(t.key)}
                className={`px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] sm:text-xs font-medium text-center transition cursor-pointer ${
                  period === t.key
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clean Responsive Custom Date Range */}
        {period === "custom" && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-0.5">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 flex-1 min-w-0">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                aria-label="Start date"
                className="w-full min-w-0 h-9 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-2.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                aria-label="End date"
                className="w-full min-w-0 h-9 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-2.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
            <button
              type="button"
              onClick={fetchPie}
              disabled={!customStart || !customEnd || loading}
              className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-40 transition shrink-0 w-full sm:w-auto cursor-pointer"
            >
              Apply Range
            </button>
          </div>
        )}
      </div>

      {/* Chart Body */}
      {loading ? (
        <div className="h-64 flex items-center justify-center text-sm text-slate-400">
          Loading chart...
        </div>
      ) : error ? (
        <div className="h-64 flex flex-col items-center justify-center gap-2.5 text-center px-4">
          <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
          <button
            type="button"
            onClick={fetchPie}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      ) : categories.length === 0 || totalAmount <= 0 ? (
        <div className="h-64 flex flex-col items-center justify-center gap-2 text-slate-400 dark:text-slate-500">
          <PieIcon className="w-8 h-8 opacity-50" />
          <p className="text-sm">No expenses recorded for this period.</p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 md:grid-cols-[230px_1fr] lg:grid-cols-[210px_1fr] xl:grid-cols-[235px_1fr] gap-5 items-center">
          {/* Interactive Donut with Zero Focus Box & Zero Overlapping Popup */}
          <div className="flex flex-col items-center gap-2">
            <div
              className="relative h-52 w-52 sm:h-56 sm:w-56 mx-auto select-none [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_.recharts-sector]:outline-none [&_.recharts-layer]:outline-none [&_*:focus]:outline-none"
              onMouseLeave={() => setHoveredId(null)}
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="total"
                    nameKey="categoryName"
                    cx="50%"
                    cy="50%"
                    innerRadius="65%"
                    outerRadius="92%"
                    paddingAngle={categories.length > 1 ? 2 : 0}
                    cornerRadius={categories.length > 1 ? 4 : 0}
                    stroke="none"
                    isAnimationActive={false}
                    onMouseEnter={(_entry, idx) => {
                      const item = categories[idx];
                      if (item) setHoveredId(item.categoryId);
                    }}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={(_entry, idx) => {
                      const item = categories[idx];
                      if (item) toggleCategory(item.categoryId);
                    }}
                  >
                    {categories.map((c) => {
                      const dimmed = activeId !== null && activeId !== c.categoryId;
                      return (
                        <Cell
                          key={c.categoryId}
                          fill={c.color || "#6366f1"}
                          fillOpacity={dimmed ? 0.28 : 1}
                          style={{
                            outline: "none",
                            cursor: "pointer",
                            transition: "fill-opacity 150ms ease",
                          }}
                        />
                      );
                    })}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>

              {/* Center Readout: shows Total by default, or exact active category */}
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                tabIndex={-1}
                aria-label={activeCategory ? "Reset selected category" : "Total spending"}
                className="absolute inset-[18%] rounded-full flex flex-col items-center justify-center text-center px-3 focus:outline-none cursor-pointer"
              >
                {activeCategory ? (
                  <>
                    <div className="flex items-center gap-1.5 max-w-full">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: activeCategory.color || "#6366f1" }}
                      />
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate max-w-[96px]">
                        {activeCategory.categoryName}
                      </span>
                    </div>
                    <span className="mt-0.5 text-base font-bold text-slate-900 dark:text-white tabular-nums leading-tight">
                      {formatINR(activeCategory.total, activeCategory.total % 1 === 0 ? 0 : 2)}
                    </span>
                    <span className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                      {activeCategory.percentage}% • {activeCategory.count} txn{activeCategory.count === 1 ? "" : "s"}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[10px] uppercase tracking-widest text-slate-400 dark:text-slate-500 font-semibold">
                      Total
                    </span>
                    <span className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white tabular-nums leading-tight">
                      ₹{totalAmount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                    </span>
                    <span className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {categories.length} categor{categories.length === 1 ? "y" : "ies"}
                    </span>
                  </>
                )}
              </button>
            </div>

            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              {selectedId !== null
                ? "Tap center or selected row to show total"
                : "Tap any slice or category for details"}
            </span>
          </div>

          {/* Interactive Clean Legend */}
          <div className="space-y-1.5 min-w-0">
            {visibleLegend.map((c) => {
              const isActive = activeId === c.categoryId;
              const isDimmed = activeId !== null && !isActive;
              return (
                <button
                  key={c.categoryId}
                  type="button"
                  onMouseEnter={() => setHoveredId(c.categoryId)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => toggleCategory(c.categoryId)}
                  className={`w-full text-left rounded-xl px-2.5 py-2 transition cursor-pointer border ${
                    isActive
                      ? "bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700"
                      : "border-transparent hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                  } ${isDimmed ? "opacity-55" : "opacity-100"}`}
                >
                  <div className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: c.color || "#6366f1" }}
                      />
                      <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                        {c.categoryName}
                      </span>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        ₹{c.total.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                      </span>{" "}
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        {c.percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(2, c.percentage))}%`,
                        backgroundColor: c.color || "#6366f1",
                      }}
                    />
                  </div>
                </button>
              );
            })}

            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllLegend((prev) => !prev)}
                className="w-full flex items-center justify-center gap-1 pt-1.5 pb-0.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition cursor-pointer"
              >
                {showAllLegend ? (
                  <>
                    Show fewer <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    Show {hiddenCount} more categor{hiddenCount === 1 ? "y" : "ies"} <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
