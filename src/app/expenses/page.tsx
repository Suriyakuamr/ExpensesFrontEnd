"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import { apiFetch, CategoryDto, downloadFile, ExpenseDto, formatINR, todayIso } from "@/lib/api";
import { Download, Pencil, Plus, Trash2, Search, X } from "lucide-react";

function ExpensesPageInner() {
  const searchParams = useSearchParams();
  const [expenses, setExpenses] = useState<ExpenseDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formCatId, setFormCatId] = useState<number>(0);
  const [formAmount, setFormAmount] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formMethod, setFormMethod] = useState("UPI");

  useEffect(() => {
    setFormDate(todayIso());
    if (searchParams.get("add") === "1") {
      setEditingId(null);
      setModalOpen(true);
    }
  }, [searchParams]);

  const loadData = useCallback(async () => {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    if (filterCat) params.set("categoryId", filterCat);
    if (search) params.set("search", search);

    const [exps, cats] = await Promise.all([
      apiFetch<ExpenseDto[]>(`/api/expenses?${params.toString()}`),
      apiFetch<CategoryDto[]>("/api/categories?includeInactive=false"),
    ]);
    setExpenses(exps);
    setCategories(cats);
    if (cats.length > 0 && formCatId === 0) setFormCatId(cats[0].categoryId);
  }, [startDate, endDate, filterCat, search, formCatId]);

  useEffect(() => {
    loadData().catch((err) => setError(err instanceof Error ? err.message : "Failed to load expenses"));
  }, [loadData]);

  const openAdd = () => {
    setEditingId(null);
    if (categories.length > 0) setFormCatId(categories[0].categoryId);
    setFormAmount("");
    setFormDate(todayIso());
    setFormDesc("");
    setFormMethod("UPI");
    setModalOpen(true);
  };

  const openEdit = (e: ExpenseDto) => {
    setEditingId(e.expenseId);
    setFormCatId(e.categoryId);
    setFormAmount(String(e.amount));
    setFormDate(e.expenseDate.slice(0, 10));
    setFormDesc(e.description);
    setFormMethod(e.paymentMethod);
    setModalOpen(true);
  };

  const handleSave = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError("");
    try {
      const payload = {
        categoryId: formCatId,
        amount: parseFloat(formAmount),
        expenseDate: formDate || todayIso(),
        description: formDesc,
        paymentMethod: formMethod,
      };

      if (editingId) {
        await apiFetch(`/api/expenses/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
      } else {
        await apiFetch("/api/expenses", { method: "POST", body: JSON.stringify(payload) });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save expense");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this expense?")) return;
    setError("");
    try {
      await apiFetch(`/api/expenses/${id}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete expense");
    }
  };

  const handleExport = async (type: "xlsx" | "csv" | "pdf") => {
    setError("");
    const p = new URLSearchParams();
    if (startDate) p.set("startDate", startDate);
    if (endDate) p.set("endDate", endDate);
    if (filterCat) p.set("categoryId", filterCat);
    try {
      await downloadFile(`/api/expenses/export/${type}?${p.toString()}`, `expenses.${type}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to export ${type.toUpperCase()}`);
    }
  };

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Transactions</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            Showing {expenses.length} record(s) — Total: {formatINR(total)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleExport("xlsx")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            Excel
          </button>
          <button
            onClick={() => handleExport("csv")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5 text-sky-600" />
            CSV
          </button>
          <button
            onClick={() => handleExport("pdf")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            PDF
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-sm">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-3 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl text-sm"
          />
        </div>
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.categoryId} value={c.categoryId}>
              {c.categoryName}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
        />
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {expenses.map((e) => (
          <div
            key={e.expenseId}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
                  style={{ backgroundColor: e.categoryColor || "#4f46e5" }}
                >
                  {e.categoryName}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                  {e.paymentMethod}
                </span>
              </div>
              <div className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                {formatINR(e.amount)}
              </div>
            </div>
            {e.description && <p className="text-sm text-slate-700 dark:text-slate-300">{e.description}</p>}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500 tabular-nums">{e.expenseDate.slice(0, 10)}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openEdit(e)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(e.expenseId)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
        {expenses.length === 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-400">
            No expenses found matching your filters.
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[11px] tracking-wider">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {expenses.map((e) => (
              <tr key={e.expenseId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="px-4 py-3 whitespace-nowrap tabular-nums text-xs text-slate-500 dark:text-slate-400">
                  {e.expenseDate.slice(0, 10)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-white"
                    style={{ backgroundColor: e.categoryColor || "#4f46e5" }}
                  >
                    {e.categoryName}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{e.description || "—"}</td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">{e.paymentMethod}</td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatINR(e.amount)}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    onClick={() => openEdit(e)}
                    className="p-1.5 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(e.expenseId)}
                    className="p-1.5 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {expenses.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                  No expenses found matching your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? "Edit Expense" : "Add Expense"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Category</label>
              <select
                value={formCatId}
                onChange={(e) => setFormCatId(Number(e.target.value))}
                className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {c.categoryName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={formAmount}
                onChange={(e) => setFormAmount(e.target.value)}
                className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Date</label>
              <input
                type="date"
                required
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Description</label>
              <input
                type="text"
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Payment Method</label>
              <select
                value={formMethod}
                onChange={(e) => setFormMethod(e.target.value)}
                className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="NetBanking">NetBanking</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function ExpensesPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="text-sm text-slate-400">Loading transactions...</div>}>
        <ExpensesPageInner />
      </Suspense>
    </AppShell>
  );
}
