"use client";

import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch, CategoryDto, ExpenseDto } from "@/lib/api";
import {
  Plus,
  Pencil,
  Power,
  Trash2,
  ChevronDown,
  ChevronUp,
  Fuel,
  Utensils,
  ShoppingCart,
  ShoppingBag,
  Plane,
  Home,
  Zap,
  Smartphone,
  Wifi,
  HeartPulse,
  Film,
  GraduationCap,
  Sparkles,
  Tag,
  MoreHorizontal,
  Calendar,
  Coffee,
  Pizza,
  Shirt,
  Car,
  Bike,
  Bus,
  Droplets,
  Flame,
  Laptop,
  Pill,
  Dumbbell,
  Scissors,
  Music,
  Gamepad2,
  BookOpen,
  Gift,
  Baby,
  PawPrint,
  Briefcase,
  Wrench,
  Shield,
  PiggyBank,
  CreditCard,
} from "lucide-react";

const ICON_OPTIONS = [
  { key: "fuel", label: "Fuel", Icon: Fuel },
  { key: "utensils", label: "Food", Icon: Utensils },
  { key: "coffee", label: "Snacks", Icon: Coffee },
  { key: "pizza", label: "Dining", Icon: Pizza },
  { key: "shopping-cart", label: "Groceries", Icon: ShoppingCart },
  { key: "shopping-bag", label: "Shopping", Icon: ShoppingBag },
  { key: "shirt", label: "Clothing", Icon: Shirt },
  { key: "plane", label: "Travel", Icon: Plane },
  { key: "car", label: "Car/Cab", Icon: Car },
  { key: "bike", label: "Bike", Icon: Bike },
  { key: "bus", label: "Transit", Icon: Bus },
  { key: "home", label: "Home", Icon: Home },
  { key: "zap", label: "Electric", Icon: Zap },
  { key: "droplets", label: "Water", Icon: Droplets },
  { key: "flame", label: "Gas", Icon: Flame },
  { key: "smartphone", label: "Mobile", Icon: Smartphone },
  { key: "wifi", label: "Internet", Icon: Wifi },
  { key: "laptop", label: "Tech", Icon: Laptop },
  { key: "heart-pulse", label: "Medical", Icon: HeartPulse },
  { key: "pill", label: "Pharmacy", Icon: Pill },
  { key: "dumbbell", label: "Gym", Icon: Dumbbell },
  { key: "scissors", label: "Salon", Icon: Scissors },
  { key: "film", label: "Media", Icon: Film },
  { key: "music", label: "Music", Icon: Music },
  { key: "gamepad-2", label: "Gaming", Icon: Gamepad2 },
  { key: "graduation-cap", label: "Education", Icon: GraduationCap },
  { key: "book-open", label: "Books", Icon: BookOpen },
  { key: "gift", label: "Gifts", Icon: Gift },
  { key: "baby", label: "Family", Icon: Baby },
  { key: "paw-print", label: "Pets", Icon: PawPrint },
  { key: "briefcase", label: "Work", Icon: Briefcase },
  { key: "wrench", label: "Repairs", Icon: Wrench },
  { key: "sparkles", label: "Care", Icon: Sparkles },
  { key: "shield", label: "Insurance", Icon: Shield },
  { key: "piggy-bank", label: "Savings", Icon: PiggyBank },
  { key: "credit-card", label: "Bills/EMI", Icon: CreditCard },
  { key: "more-horizontal", label: "Other", Icon: MoreHorizontal },
  { key: "tag", label: "Tag", Icon: Tag },
];

function renderCategoryIcon(iconKey: string, className = "w-5 h-5") {
  const found = ICON_OPTIONS.find((o) => o.key === iconKey);
  const IconComp = found ? found.Icon : Tag;
  return <IconComp className={className} />;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("tag");
  const [editing, setEditing] = useState<CategoryDto | null>(null);
  const [error, setError] = useState("");

  // Expandable category transactions state
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [txByCat, setTxByCat] = useState<Record<number, ExpenseDto[]>>({});
  const [loadingCatId, setLoadingCatId] = useState<number | null>(null);

  const loadCategories = useCallback(async () => {
    const data = await apiFetch<CategoryDto[]>("/api/categories?includeInactive=true");
    setCategories(data);
  }, []);

  useEffect(() => {
    loadCategories().catch(console.error);
  }, [loadCategories]);

  const toggleExpand = async (categoryId: number) => {
    if (expandedId === categoryId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(categoryId);
    setLoadingCatId(categoryId);
    try {
      const list = await apiFetch<ExpenseDto[]>(`/api/expenses?categoryId=${categoryId}`);
      setTxByCat((prev) => ({ ...prev, [categoryId]: list }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load transactions");
    } finally {
      setLoadingCatId(null);
    }
  };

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
            color: editing.color,
            isActive: editing.isActive,
          }),
        });
        setEditing(null);
      } else {
        await apiFetch("/api/categories", {
          method: "POST",
          body: JSON.stringify({ categoryName: name, icon }),
        });
      }
      setName("");
      setIcon("tag");
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save category");
    }
  };

  const toggleActive = async (e: React.MouseEvent, c: CategoryDto) => {
    e.stopPropagation();
    await apiFetch(`/api/categories/${c.categoryId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    await loadCategories();
  };

  const handleDelete = async (e: React.MouseEvent, c: CategoryDto) => {
    e.stopPropagation();
    if (!confirm(`Delete category "${c.categoryName}"?`)) return;
    setError("");
    try {
      await apiFetch(`/api/categories/${c.categoryId}`, { method: "DELETE" });
      if (editing?.categoryId === c.categoryId) {
        setEditing(null);
        setName("");
      }
      if (expandedId === c.categoryId) setExpandedId(null);
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete category");
    }
  };

  const startEdit = (e: React.MouseEvent, c: CategoryDto) => {
    e.stopPropagation();
    setEditing(c);
    setName(c.categoryName);
    setIcon(c.icon || "tag");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Expense Categories</h1>
          <p className="text-sm text-slate-500">
            Tap any category to view its transactions, or create, rename, and customize icons
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="text-sm font-semibold text-slate-800">
            {editing ? `Editing "${editing.categoryName}"` : "Create New Category"}
          </div>
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-center">
            <input
              type="text"
              required
              placeholder="Category Name (e.g. Bike Maintenance)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 min-h-[44px] border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 sm:flex-initial h-11 flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 text-sm font-semibold"
              >
                <Plus className="w-4 h-4" />
                {editing ? "Update" : "Create"}
              </button>
              {editing && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setName("");
                    setIcon("tag");
                  }}
                  className="h-11 px-4 border border-slate-300 rounded-xl text-sm"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          {/* Visual Icon Picker */}
          <div>
            <div className="text-xs font-medium text-slate-500 mb-2">Choose Icon</div>
            <div className="flex flex-wrap gap-2">
              {ICON_OPTIONS.map(({ key, label, Icon }) => {
                const selected = icon === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setIcon(key)}
                    title={label}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-medium transition ${
                      selected
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 shadow-xs"
                        : "border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {categories.map((c) => {
            const isExpanded = expandedId === c.categoryId;
            const txList = txByCat[c.categoryId] ?? [];
            const isLoadingTx = loadingCatId === c.categoryId;

            return (
              <div
                key={c.categoryId}
                onClick={() => toggleExpand(c.categoryId)}
                style={{ borderLeftWidth: "4px", borderLeftColor: c.color || "#6366f1" }}
                className={`bg-white rounded-2xl border border-slate-200 shadow-sm transition cursor-pointer hover:shadow-md ${
                  c.isActive ? "" : "opacity-60"
                }`}
              >
                <div className="p-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                      style={{ backgroundColor: c.color || "#6366f1" }}
                    >
                      {renderCategoryIcon(c.icon, "w-5 h-5")}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{c.categoryName}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-slate-700">
                          ₹{c.totalSpent.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5 text-indigo-600 font-medium">
                          {c.transactionCount} txn{c.transactionCount === 1 ? "" : "s"}
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => startEdit(e, c)}
                      className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                      title="Rename / Edit Icon"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => toggleActive(e, c)}
                      className={`p-2 rounded-lg ${
                        c.isActive
                          ? "text-emerald-600 hover:text-rose-600 hover:bg-rose-50"
                          : "text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
                      }`}
                      title={c.isActive ? "Deactivate" : "Activate"}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, c)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Expandable Transactions Dropdown */}
                {isExpanded && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 rounded-b-2xl space-y-2 cursor-default"
                  >
                    {isLoadingTx ? (
                      <div className="text-xs text-slate-400 py-2 text-center">Loading transactions...</div>
                    ) : txList.length === 0 ? (
                      <div className="text-xs text-slate-400 py-2 text-center">
                        No transactions recorded under {c.categoryName} yet.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                        {txList.map((tx) => (
                          <div
                            key={tx.expenseId}
                            className="bg-white rounded-xl border border-slate-200/80 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-medium text-slate-800 truncate">
                                {tx.description || c.categoryName}
                              </div>
                              <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {new Date(tx.expenseDate).toLocaleDateString("en-IN", {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                                  {tx.paymentMethod}
                                </span>
                              </div>
                            </div>
                            <div className="font-bold text-slate-900 shrink-0">
                              ₹{tx.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
