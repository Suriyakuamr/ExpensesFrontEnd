"use client";

import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch, CategoryDto, downloadFile, ExpenseDto } from "@/lib/api";
import { Download, Pencil, Plus, Trash2, Search } from "lucide-react";

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<ExpenseDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formCatId, setFormCatId] = useState<number>(0);
  const [formAmount, setFormAmount] = useState("");
  const [formDate, setFormDate] = useState("2026-12-13");

  useEffect(() => {
    setFormDate(new Date().toISOString().slice(0, 10));
  }, []);
  const [formDesc, setFormDesc] = useState("");
  const [formMethod, setFormMethod] = useState("UPI");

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
    loadData().catch(console.error);
  }, [loadData]);

  const openAdd = () => {
    setEditingId(null);
    if (categories.length > 0) setFormCatId(categories[0].categoryId);
    setFormAmount("");
    setFormDate(new Date().toISOString().slice(0, 10));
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
    const payload = {
      categoryId: formCatId,
      amount: parseFloat(formAmount),
      expenseDate: formDate,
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
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this expense?")) return;
    await apiFetch(`/api/expenses/${id}`, { method: "DELETE" });
    await loadData();
  };

  const buildExportQuery = () => {
    const p = new URLSearchParams();
    if (startDate) p.set("startDate", startDate);
    if (endDate) p.set("endDate", endDate);
    if (filterCat) p.set("categoryId", filterCat);
    return p.toString();
  };

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Expense History</h1>
            <p className="text-sm text-slate-500">
              Showing {expenses.length} record(s) — Total: ₹{total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => downloadFile(`/api/expenses/export/xlsx?${buildExportQuery()}`, "expenses.xlsx")}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium hover:bg-slate-50"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              Excel
            </button>
            <button
              onClick={() => downloadFile(`/api/expenses/export/csv?${buildExportQuery()}`, "expenses.csv")}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium hover:bg-slate-50"
            >
              <Download className="w-4 h-4 text-sky-600" />
              CSV
            </button>
            <button
              onClick={() => downloadFile(`/api/expenses/export/pdf?${buildExportQuery()}`, "expenses.pdf")}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium hover:bg-slate-50"
            >
              <Download className="w-4 h-4 text-rose-600" />
              PDF
            </button>
            <button
              onClick={openAdd}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Add Expense
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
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
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {expenses.map((e) => (
            <div key={e.expenseId} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold text-white"
                    style={{ backgroundColor: e.categoryColor || "#6366f1" }}
                  >
                    {e.categoryName}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                    {e.paymentMethod}
                  </span>
                </div>
                <div className="text-lg font-bold text-slate-900">
                  ₹{e.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </div>
              </div>
              {e.description && (
                <p className="text-sm text-slate-700">{e.description}</p>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500">{e.expenseDate.slice(0, 10)}</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEdit(e)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 active:bg-slate-100"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(e.expenseId)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-medium text-rose-600 active:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
          {expenses.length === 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-400">
              No expenses found matching your filters.
            </div>
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenses.map((e) => (
                <tr key={e.expenseId} className="hover:bg-slate-50">
                  <td className="px-4 py-3 whitespace-nowrap">{e.expenseDate.slice(0, 10)}</td>
                  <td className="px-4 py-3">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium text-white"
                      style={{ backgroundColor: e.categoryColor || "#6366f1" }}
                    >
                      {e.categoryName}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{e.description || "—"}</td>
                  <td className="px-4 py-3 text-slate-500">{e.paymentMethod}</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">
                    ₹{e.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      onClick={() => openEdit(e)}
                      className="p-1.5 text-slate-500 hover:text-indigo-600"
                      title="Edit"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(e.expenseId)}
                      className="p-1.5 text-slate-500 hover:text-rose-600"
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
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? "Edit Expense" : "Add Expense"}
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <select
                value={formCatId}
                onChange={(e) => setFormCatId(Number(e.target.value))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {c.categoryName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={formAmount}
                onChange={(e) => setFormAmount(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
              <input
                type="date"
                required
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
              <input
                type="text"
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Payment Method</label>
              <select
                value={formMethod}
                onChange={(e) => setFormMethod(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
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
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
