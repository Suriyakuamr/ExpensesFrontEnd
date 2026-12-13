"use client";

import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch, CategoryDto } from "@/lib/api";
import { Plus, Pencil, Power, Trash2 } from "lucide-react";

const COLORS = [
  "#f97316", "#ef4444", "#22c55e", "#ec4899", "#3b82f6",
  "#8b5cf6", "#eab308", "#06b6d4", "#14b8a6", "#64748b",
];

const ICONS = ["fuel", "utensils", "shopping-cart", "shopping-bag", "plane", "home", "zap", "smartphone", "wifi", "heart-pulse", "film", "graduation-cap", "sparkles", "tag"];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("tag");
  const [color, setColor] = useState("#6366f1");
  const [editing, setEditing] = useState<CategoryDto | null>(null);
  const [error, setError] = useState("");

  const loadCategories = useCallback(async () => {
    const data = await apiFetch<CategoryDto[]>("/api/categories?includeInactive=true");
    setCategories(data);
  }, []);

  useEffect(() => {
    loadCategories().catch(console.error);
  }, [loadCategories]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      if (editing) {
        await apiFetch(`/api/categories/${editing.categoryId}`, {
          method: "PUT",
          body: JSON.stringify({
            categoryName: name,
            icon,
            color,
            isActive: editing.isActive,
          }),
        });
        setEditing(null);
      } else {
        await apiFetch("/api/categories", {
          method: "POST",
          body: JSON.stringify({ categoryName: name, icon, color }),
        });
      }
      setName("");
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save category");
    }
  };

  const toggleActive = async (c: CategoryDto) => {
    await apiFetch(`/api/categories/${c.categoryId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    await loadCategories();
  };

  const handleDelete = async (c: CategoryDto) => {
    if (!confirm(`Delete category "${c.categoryName}"?`)) return;
    setError("");
    try {
      await apiFetch(`/api/categories/${c.categoryId}`, { method: "DELETE" });
      if (editing?.categoryId === c.categoryId) {
        setEditing(null);
        setName("");
      }
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete category");
    }
  };

  const startEdit = (c: CategoryDto) => {
    setEditing(c);
    setName(c.categoryName);
    setIcon(c.icon);
    setColor(c.color);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Expense Categories</h1>
          <p className="text-sm text-slate-500">Create, customize, or deactivate your personal categories</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="text-sm font-semibold text-slate-800">
            {editing ? `Editing "${editing.categoryName}"` : "Create New Category"}
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Category Name (e.g. Bike Maintenance)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <select
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            >
              {ICONS.map((ic) => (
                <option key={ic} value={ic}>{ic}</option>
              ))}
            </select>
            <div className="flex items-center gap-1.5 flex-wrap">
              {COLORS.map((col) => (
                <button
                  type="button"
                  key={col}
                  onClick={() => setColor(col)}
                  className={`w-6 h-6 rounded-full border-2 ${color === col ? "border-slate-900 scale-110" : "border-transparent"}`}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2 text-sm font-semibold"
              >
                <Plus className="w-4 h-4" />
                {editing ? "Update" : "Create"}
              </button>
              {editing && (
                <button
                  type="button"
                  onClick={() => { setEditing(null); setName(""); }}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((c) => (
            <div
              key={c.categoryId}
              className={`bg-white rounded-xl border p-4 shadow-sm flex items-center justify-between ${
                c.isActive ? "border-slate-200" : "border-slate-200 opacity-60"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-xs font-bold uppercase"
                  style={{ backgroundColor: c.color }}
                >
                  {c.categoryName.slice(0, 2)}
                </div>
                <div>
                  <div className="font-semibold text-slate-900">{c.categoryName}</div>
                  <div className="text-xs text-slate-500">
                    ₹{c.totalSpent.toLocaleString("en-IN", { minimumFractionDigits: 2 })} • {c.transactionCount} txns
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => startEdit(c)}
                  className="p-2 text-slate-500 hover:text-indigo-600"
                  title="Rename / Edit"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => toggleActive(c)}
                  className={`p-2 ${c.isActive ? "text-emerald-600 hover:text-rose-600" : "text-slate-400 hover:text-emerald-600"}`}
                  title={c.isActive ? "Deactivate" : "Activate"}
                >
                  <Power className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(c)}
                  className="p-2 text-slate-400 hover:text-rose-600"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
