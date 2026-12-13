"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch, CategoryDto } from "@/lib/api";
import { Upload, CheckCircle2, AlertTriangle, FileSpreadsheet } from "lucide-react";

interface Candidate {
  sourceRow: number;
  sourceCol: number;
  sheetName: string;
  monthName: string | null;
  detectedMonth: number | null;
  detectedYear: number | null;
  rawDescription: string;
  amount: number;
  isSummaryRow: boolean;
  summaryReason: string | null;
  suggestedDate: string | null;
  suggestedCategoryId: number | null;
  suggestedCategoryName: string | null;
  isDuplicate: boolean;
}

interface PreviewResponse {
  fileName: string;
  fileHash: string;
  fileAlreadyImported: boolean;
  sheetNames: string[];
  detectedMonthColumns: string[];
  rawPreviewGrid: string[][];
  candidates: Candidate[];
}

interface EditableRow extends Candidate {
  include: boolean;
  assignedDate: string;
  assignedCategoryId: number;
  editedDescription: string;
  paymentMethod: string;
}

interface ImportResult {
  importId: number;
  fileName: string;
  totalRecords: number;
  successfulRecords: number;
  failedRecords: number;
  importStatus: string;
}

export default function ImportPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [rows, setRows] = useState<EditableRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<CategoryDto[]>("/api/categories?includeInactive=false")
      .then(setCategories)
      .catch(console.error);
  }, []);

  const handleUploadPreview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await apiFetch<PreviewResponse>("/api/import/preview", {
        method: "POST",
        body: form,
      });
      setPreview(res);

      const defaultCatId = categories[0]?.categoryId ?? 0;
      const mapped: EditableRow[] = res.candidates.map((c) => {
        const yr = c.detectedYear || new Date().getFullYear();
        const mo = c.detectedMonth ? String(c.detectedMonth).padStart(2, "0") : "01";
        const fallbackDate = c.suggestedDate ? c.suggestedDate.slice(0, 10) : `${yr}-${mo}-01`;
        return {
          ...c,
          include: !c.isSummaryRow && !c.isDuplicate,
          assignedDate: c.suggestedDate ? c.suggestedDate.slice(0, 10) : (c.detectedMonth ? fallbackDate : ""),
          assignedCategoryId: c.suggestedCategoryId ?? defaultCatId,
          editedDescription: c.rawDescription,
          paymentMethod: "UPI",
        };
      });
      setRows(mapped);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to preview workbook");
    } finally {
      setLoading(false);
    }
  };

  const updateRow = (idx: number, patch: Partial<EditableRow>) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const handleConfirmImport = async () => {
    if (!preview) return;
    const selected = rows.filter((r) => r.include);
    if (selected.length === 0) {
      setError("Please select at least one row to import.");
      return;
    }
    const missingDate = selected.find((r) => !r.assignedDate);
    if (missingDate) {
      setError(`Row ${missingDate.sourceRow} (${missingDate.editedDescription}) is missing an assigned expense date.`);
      return;
    }

    setError("");
    setSaving(true);
    try {
      const res = await apiFetch<ImportResult>("/api/import/confirm", {
        method: "POST",
        body: JSON.stringify({
          fileName: preview.fileName,
          fileHash: preview.fileHash,
          rows: selected.map((r) => ({
            sourceRow: r.sourceRow,
            categoryId: r.assignedCategoryId,
            amount: r.amount,
            expenseDate: r.assignedDate,
            description: r.editedDescription,
            paymentMethod: r.paymentMethod,
          })),
        }),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Excel Expense Importer</h1>
          <p className="text-sm text-slate-500">
            Upload your monthly workbook (e.g. 2026.xlsx), review detected entries, exclude summary rows, and confirm dates &amp; categories before saving.
          </p>
        </div>

        <form onSubmit={handleUploadPreview} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-slate-700 text-sm font-medium">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            <span>Select .xlsx file:</span>
          </div>
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="text-sm"
          />
          <button
            type="submit"
            disabled={!file || loading}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            {loading ? "Analyzing..." : "Preview Workbook"}
          </button>
        </form>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {result && (
          <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Import {result.importStatus} (Import #{result.importId})
            </div>
            <p className="text-sm">
              Total Selected: {result.totalRecords} | Saved: {result.successfulRecords} | Skipped/Failed: {result.failedRecords}
            </p>
          </div>
        )}

        {preview && (
          <div className="space-y-6">
            {preview.fileAlreadyImported && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                This exact workbook file has already been imported previously. Duplicate rows are unchecked automatically.
              </div>
            )}

            {/* Original Grid Preview */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-800 mb-2">
                Original Spreadsheet Preview ({preview.fileName}) — Detected Months:{" "}
                {preview.detectedMonthColumns.length > 0 ? preview.detectedMonthColumns.join(", ") : "None"}
              </h2>
              <div className="overflow-x-auto max-h-60 border border-slate-200 rounded-lg">
                <table className="w-full text-xs">
                  <tbody>
                    {preview.rawPreviewGrid.map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx === 0 ? "bg-slate-100 font-semibold" : "border-t border-slate-100"}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-2.5 py-1.5 border-r border-slate-100 whitespace-nowrap">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mapping & Confirmation Table */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-800">
                  Detected Entries ({rows.filter((r) => r.include).length} selected for import)
                </h2>
                <button
                  onClick={handleConfirmImport}
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {saving ? "Importing..." : "Approve & Save Selected"}
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b text-slate-600 uppercase">
                    <tr>
                      <th className="p-2.5">Import</th>
                      <th className="p-2.5">Row/Month</th>
                      <th className="p-2.5">Description</th>
                      <th className="p-2.5">Amount</th>
                      <th className="p-2.5">Assign Date</th>
                      <th className="p-2.5">Category</th>
                      <th className="p-2.5">Flags</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((r, idx) => (
                      <tr key={idx} className={r.isSummaryRow ? "bg-amber-50/50" : ""}>
                        <td className="p-2.5">
                          <input
                            type="checkbox"
                            checked={r.include}
                            onChange={(e) => updateRow(idx, { include: e.target.checked })}
                          />
                        </td>
                        <td className="p-2.5 whitespace-nowrap">
                          R{r.sourceRow} {r.monthName ? `(${r.monthName})` : ""}
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={r.editedDescription}
                            onChange={(e) => updateRow(idx, { editedDescription: e.target.value })}
                            className="border border-slate-300 rounded px-2 py-1 w-40"
                          />
                        </td>
                        <td className="p-2.5 font-semibold">₹{r.amount.toLocaleString("en-IN")}</td>
                        <td className="p-2.5">
                          <input
                            type="date"
                            value={r.assignedDate}
                            onChange={(e) => updateRow(idx, { assignedDate: e.target.value })}
                            className="border border-slate-300 rounded px-2 py-1"
                          />
                        </td>
                        <td className="p-2.5">
                          <select
                            value={r.assignedCategoryId}
                            onChange={(e) => updateRow(idx, { assignedCategoryId: Number(e.target.value) })}
                            className="border border-slate-300 rounded px-2 py-1"
                          >
                            {categories.map((c) => (
                              <option key={c.categoryId} value={c.categoryId}>
                                {c.categoryName}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-2.5">
                          {r.isSummaryRow && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">
                              {r.summaryReason || "Summary Row"}
                            </span>
                          )}
                          {r.isDuplicate && (
                            <span className="ml-1 px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-medium">
                              Duplicate
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
