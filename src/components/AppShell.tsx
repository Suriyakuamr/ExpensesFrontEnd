"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  PlusCircle,
  Receipt,
  Tags,
  BarChart3,
  FileBarChart2,
  Bot,
  Cloud,
  FileSpreadsheet,
  History,
  Settings,
  ShieldCheck,
  LogOut,
  Grid,
  X,
  Sun,
  Moon,
} from "lucide-react";
import { clearAuth, getStoredUser, getToken, UserDto } from "@/lib/api";

const primaryNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/expenses?add=1", matchHref: "/add", label: "Add Expense", icon: PlusCircle },
  { href: "/expenses", label: "Transactions", icon: Receipt },
  { href: "/categories", label: "Categories", icon: Tags },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/reports", label: "Reports", icon: FileBarChart2 },
  { href: "/assistant", label: "AI Expense Assistant", icon: Bot },
  { href: "/google", label: "Google Integration", icon: Cloud },
];

const secondaryNav = [
  { href: "/import", label: "Excel Import", icon: FileSpreadsheet },
  { href: "/import/history", label: "Import History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
];

const mobileBottomTabs = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/expenses", label: "Txns", icon: Receipt },
  { href: "/reports", label: "Reports", icon: FileBarChart2 },
  { href: "/assistant", label: "AI", icon: Bot },
];

const moreItems = [
  { href: "/categories", label: "Categories", icon: Tags, color: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300" },
  { href: "/analytics", label: "Analytics", icon: BarChart3, color: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300" },
  { href: "/google", label: "Google Integration", icon: Cloud, color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300" },
  { href: "/import", label: "Excel Import", icon: FileSpreadsheet, color: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300" },
  { href: "/import/history", label: "Import History", icon: History, color: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300" },
  { href: "/settings", label: "Settings", icon: Settings, color: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserDto | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const token = getToken();
    const u = getStoredUser();
    if (!token || !u) {
      router.replace("/login");
      return;
    }
    setUser(u);
    setDark(document.documentElement.classList.contains("dark"));
  }, [router]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("et_theme", next ? "dark" : "light");
  };

  const handleLogout = () => {
    clearAuth();
    router.replace("/login");
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 text-sm">
        Loading MyExpenses...
      </div>
    );
  }

  const isMoreActive = ["/categories", "/analytics", "/google", "/import", "/import/history", "/settings", "/admin"].includes(pathname);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col md:flex-row transition-colors">
      {/* Mobile Brand Header */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <Link href="/dashboard" className="flex items-center gap-2.5 font-semibold text-slate-900 dark:text-white">
          <img src="/logo.png" alt="MyExpenses" className="w-7 h-7 rounded-lg" />
          <span className="text-base tracking-tight">MyExpenses</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <Link
            href="/settings"
            className="flex items-center gap-2 px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[11px] uppercase">
              {user.name.slice(0, 1)}
            </span>
          </Link>
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:sticky md:top-0 md:h-screen bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shrink-0 justify-between overflow-y-auto">
        <div>
          <div className="flex items-center justify-between px-5 py-5 border-b border-slate-100 dark:border-slate-800">
            <Link href="/dashboard" className="flex items-center gap-3">
              <img src="/logo.png" alt="MyExpenses" className="w-8 h-8 rounded-xl shadow-xs" />
              <div>
                <div className="font-bold text-slate-900 dark:text-white leading-tight tracking-tight">
                  MyExpenses
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Finance &amp; AI Suite
                </div>
              </div>
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <nav className="p-3 space-y-0.5">
            <div className="px-3 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Workspace
            </div>
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || (item.matchHref && pathname === item.matchHref);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition ${
                    active
                      ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}

            <div className="px-3 pt-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Data &amp; System
            </div>
            {secondaryNav.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition ${
                    active
                      ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}

            {user.role === "SuperAdmin" && (
              <Link
                href="/admin"
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition ${
                  pathname === "/admin"
                    ? "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                    : "text-amber-700 dark:text-amber-400 hover:bg-amber-50/70 dark:hover:bg-slate-800/70"
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Super Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-semibold uppercase shrink-0">
              {user.name.slice(0, 1)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{user.name}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user.email}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 pb-24 md:p-8 md:pb-10 max-w-7xl w-full mx-auto">
        {children}
      </main>

      {/* Mobile Bottom Sheet ("More") */}
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full bg-white dark:bg-slate-900 rounded-t-3xl p-5 pb-24 shadow-2xl space-y-4 border-t border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">{user.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{user.email}</div>
              </div>
              <button
                onClick={() => setMoreOpen(false)}
                className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {moreItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex items-center gap-2.5 p-3 rounded-2xl border transition ${
                      active
                        ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-500/10"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                    }`}
                  >
                    <div className={`p-2 rounded-xl ${item.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.label}
                    </span>
                  </Link>
                );
              })}

              {user.role === "SuperAdmin" && (
                <Link
                  href="/admin"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2.5 p-3 rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/10"
                >
                  <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-amber-900 dark:text-amber-200">Super Admin</span>
                </Link>
              )}
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold text-sm"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-1 py-1.5 shadow-lg">
        {mobileBottomTabs.map((tab) => {
          const Icon = tab.icon;
          const active = pathname === tab.href && !moreOpen;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              onClick={() => setMoreOpen(false)}
              className={`flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl text-[11px] font-medium transition min-w-[58px] ${
                active
                  ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}

        <button
          onClick={() => setMoreOpen(!moreOpen)}
          className={`flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl text-[11px] font-medium transition min-w-[58px] ${
            moreOpen || isMoreActive
              ? "text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          <Grid className="w-5 h-5 mb-0.5" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
