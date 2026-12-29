"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import {
  apiFetch,
  CategoryDto,
  downloadFile,
  formatINR,
  GoogleReportExportResponse,
  ReportPreviewDto,
  todayIso,
} from "@/lib/api";
import {
  FileSpreadsheet,
  Download,
  CloudUpload,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Layers,
  History,
} from "lucide-react";

type ReportType = "daily" | "weekly" | "monthly" | "yearly" | "category" | "custom" | "overall";

const REPORT_TYPES: { id: ReportType; label: string; desc: string }[] = [
  { id: "daily", label: "Daily", desc: "Single day breakdown" },
  { id: "weekly", label: "Weekly", desc: "Mon–Sun spending" },
  { id: "monthly", label: "Monthly", desc: "Full calendar month" },
  { id: "yearly", label: "Yearly", desc: "12-month analysis" },
  { id: "category", label: "Category", desc: "Specific category" },
  { id: "custom", label: "Custom Range", desc: "Any start & end date" },
  { id: "overall", label: "Overall", desc: "All recorded dates" },
];

interface ReportAuditItem {
  auditLogId: number;
  action: string;
  targetId?: string;
  details?: string;
  createdAt: string;
}

export default function ReportsPage() {
  const [reportType, setReportType] = useState<ReportType>("monthly");
  const [date, setDate] = useState("");
  const [year, setYear] = useState<number>(2026);
  const [month, setMonth] = useState<number>(1);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");

  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [preview, setPreview] = useState<ReportPreviewDto | null>(null);
  const [history, setHistory] = useState<ReportAuditItem[]>([]);

  const [previewLoading, setPreviewLoading] = useState(false);
  const [excelLoading, setExcelLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [googleResult, setGoogleResult] = useState<GoogleReportExportResponse | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const now = new Date();
    setDate(todayIso());
    setYear(now.getFullYear());
    setMonth(now.getMonth() + 1);
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const offset = firstOfMonth.getTimezoneOffset() * 60000;
    setStartDate(new Date(firstOfMonth.getTime() - offset).toISOString().slice(0, 10));
    setEndDate(todayIso());

    apiFetch<CategoryDto[]>("/api/categories?includeInactive=true").then(setCategories).catch(() => {});
    apiFetch<ReportAuditItem[]>("/api/reports/history").then(setHistory).catch(() => {});
  }, []);

  const buildPayload = useCallback(() => {
    return {
      reportType,
      date: reportType === "daily" || reportType === "weekly" ? date || undefined : undefined,
      year: reportType === "monthly" || reportType === "yearly" ? year : undefined,
      month: reportType === "monthly" ? month : undefined,
      startDate: reportType === "custom" || (reportType === "category" && startDate) ? startDate || undefined : undefined,
      endDate: reportType === "custom" || (reportType === "category" && endDate) ? endDate || undefined : undefined,
      categoryId: reportType === "category" && categoryId ? Number(categoryId) : undefined,
    };
  }, [reportType, date, year, month, startDate, endDate, categoryId]);

  const loadPreview = async () => {
    setErrorMsg("");
    setSuccessMsg("");
    setGoogleResult(null);
    setPreviewLoading(true);
    try {
      const res = await apiFetch<ReportPreviewDto>("/api/reports/preview", {
        method: "POST",
        body: JSON.stringify(buildPayload()),
      });
      setPreview(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load report preview");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDownloadExcel = async () => {
    setErrorMsg("");
    setSuccessMsg("");
    setExcelLoading(true);
    try {
      await downloadFile("/api/reports/export/xlsx", `MyExpenses_${reportType}.xlsx`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      setSuccessMsg("Formatted 4-sheet Excel (.xlsx) report downloaded successfully.");
      apiFetch<ReportAuditItem[]>("/api/reports/history").then(setHistory).catch(() => {});
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Excel export failed");
    } finally {
      setExcelLoading(false);
    }
  };

  const handleExportGoogle = async () => {
    setErrorMsg("");
    setSuccessMsg("");
    setGoogleResult(null);
    setGoogleLoading(true);
    try {
      const res = await apiFetch<GoogleReportExportResponse>("/api/reports/export/google", {
        method: "POST",
        body: JSON.stringify(buildPayload()),
      });
      setGoogleResult(res);
      if (res.success) {
        setSuccessMsg(res.message || "Google Sheets report created successfully.");
      } else {
        setErrorMsg(res.message || "Google Sheets export failed. Use Download Excel (.xlsx) as fallback.");
      }
      apiFetch<ReportAuditItem[]>("/api/reports/history").then(setHistory).catch(() => {});
    } catch (err) {
      setErrorMsg(
        `${err instanceof Error ? err.message : "Google Sheets export failed."} You can still download the formatted local .xlsx report below.`
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Reports</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Generate formatted 4-sheet Excel (.xlsx) or Google Sheets reports
            </p>
          </div>
          <Link
            href="/google"
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Manage Google Integration →
          </Link>
        </div>

        {/* Report Type Selector */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
              1. Select Report Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {REPORT_TYPES.map((rt) => (
                <button
                  key={rt.id}
                  type="button"
                  onClick={() => {
                    setReportType(rt.id);
                    setPreview(null);
                    setGoogleResult(null);
                    setErrorMsg("");
                  }}
                  className={`text-left p-3 rounded-xl border transition ${
                    reportType === rt.id
                      ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-900 dark:text-indigo-200"
                      : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div className="text-xs font-semibold">{rt.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{rt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Contextual Parameters */}
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              2. Configure Period &amp; Filters
            </label>
            <div className="flex flex-wrap items-end gap-3">
              {(reportType === "daily" || reportType === "weekly") && (
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    {reportType === "daily" ? "Date" : "Reference Date in Week"}
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
                  />
                </div>
              )}

              {(reportType === "monthly" || reportType === "yearly") && (
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Year</label>
                  <input
                    type="number"
                    min={2000}
                    max={2100}
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="h-10 w-28 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
                  />
                </div>
              )}

              {reportType === "monthly" && (
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Month</label>
                  <select
                    value={month}
                    onChange={(e) => setMonth(Number(e.target.value))}
                    className="h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
                  >
                    {[
                      "January","February","March","April","May","June",
                      "July","August","September","October","November","December",
                    ].map((mName, idx) => (
                      <option key={mName} value={idx + 1}>{mName}</option>
                    ))}
                  </select>
                </div>
              )}

              {reportType === "category" && (
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
                  >
                    <option value="">All Categories</option>
                    {categories.map((c) => (
                      <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>
                    ))}
                  </select>
                </div>
              )}

              {(reportType === "custom" || reportType === "category") && (
                <>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Start Date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">End Date</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={loadPreview}
              disabled={previewLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold disabled:opacity-50"
            >
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              {previewLoading ? "Previewing..." : "Preview Summary"}
            </button>
            <button
              type="button"
              onClick={handleDownloadExcel}
              disabled={excelLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs disabled:opacity-50 transition"
            >
              <Download className="w-4 h-4" />
              {excelLoading ? "Generating .xlsx..." : "Export to Excel (.xlsx)"}
            </button>
            <button
              type="button"
              onClick={handleExportGoogle}
              disabled={googleLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs disabled:opacity-50 transition"
            >
              <CloudUpload className="w-4 h-4" />
              {googleLoading ? "Exporting to Google..." : "Export to Google Sheets"}
            </button>
          </div>

          {/* Included Sheets Info */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Workbook sheets:</span>
            {["Expense Summary", "Transactions", "Category Analysis", "Monthly Analysis"].map((s) => (
              <span
                key={s}
                className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
              >
                {s}
              </span>
            ))}
          </div>
        </div>

        {/* Feedback Banners */}
        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-sm flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600" />
            <div className="space-y-1 flex-1">
              <div className="font-semibold">{successMsg}</div>
              {googleResult?.spreadsheetUrl && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={googleResult.spreadsheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    Open Google Sheet
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <span className="text-xs opacity-80">
                    Method: {googleResult.method} • Export verified: {googleResult.exportVerified ? "Yes" : "Pending"}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 text-sm flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1 space-y-2">
              <p>{errorMsg}</p>
              <button
                type="button"
                onClick={handleDownloadExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Download Local .xlsx Fallback
              </button>
            </div>
          </div>
        )}

        {/* Live Report Preview */}
        {preview && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{preview.reportTitle}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Period: {preview.periodLabel}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                <div className="text-xs text-slate-500 dark:text-slate-400">Total Expenses</div>
                <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                  {formatINR(preview.totalExpenses)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                <div className="text-xs text-slate-500 dark:text-slate-400">Transactions</div>
                <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                  {preview.totalTransactions}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                <div className="text-xs text-slate-500 dark:text-slate-400">Average Daily</div>
                <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
                  {formatINR(preview.averageDailyExpense)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                <div className="text-xs text-slate-500 dark:text-slate-400">Highest Category</div>
                <div className="text-lg font-bold text-indigo-600 dark:text-indigo-400 truncate mt-1">
                  {preview.highestExpenseCategory}
                </div>
              </div>
            </div>

            {preview.categoryAnalysis.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase">
                    <tr>
                      <th className="py-2 pr-3">Category</th>
                      <th className="py-2 pr-3 text-right">Amount</th>
                      <th className="py-2 pr-3 text-right">% Share</th>
                      <th className="py-2 text-right">Txns</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {preview.categoryAnalysis.map((c) => (
                      <tr key={c.category}>
                        <td className="py-2 pr-3 font-medium text-slate-800 dark:text-slate-200">{c.category}</td>
                        <td className="py-2 pr-3 text-right tabular-nums font-semibold">{formatINR(c.totalAmount)}</td>
                        <td className="py-2 pr-3 text-right tabular-nums text-slate-500">{c.percentage}%</td>
                        <td className="py-2 text-right tabular-nums text-slate-500">{c.transactionCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Recent Report History */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <History className="w-4 h-4 text-slate-400" />
            Recent Report Activity
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-slate-400">No reports generated yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {history.slice(0, 8).map((h) => (
                <div key={h.auditLogId} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{h.action}</span>
                    {h.details && (
                      <span className="block text-slate-500 dark:text-slate-400 truncate">{h.details}</span>
                    )}
                  </div>
                  <span className="text-slate-400 whitespace-nowrap tabular-nums">
                    {new Date(h.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
