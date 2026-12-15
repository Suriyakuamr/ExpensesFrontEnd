"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Receipt,
  Tags,
  BarChart3,
  FileSpreadsheet,
  History,
  Bot,
  Settings,
  ShieldCheck,
  LogOut,
  Grid,
  X,
} from "lucide-react";
import { clearAuth, getStoredUser, getToken, UserDto } from "@/lib/api";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/expenses", label: "Expenses", icon: Receipt },
  { href: "/categories", label: "Categories", icon: Tags },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/import", label: "Excel Import", icon: FileSpreadsheet },
  { href: "/import/history", label: "Import History", icon: History },
  { href: "/assistant", label: "AI Assistant", icon: Bot },
  { href: "/settings", label: "Settings", icon: Settings },
];

const mobileBottomTabs = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/expenses", label: "Expenses", icon: Receipt },
  { href: "/categories", label: "Categories", icon: Tags },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
];

const moreItems = [
  { href: "/assistant", label: "AI Assistant", icon: Bot, color: "bg-indigo-50 text-indigo-600" },
  { href: "/import", label: "Excel Import", icon: FileSpreadsheet, color: "bg-emerald-50 text-emerald-600" },
  { href: "/import/history", label: "Import History", icon: History, color: "bg-sky-50 text-sky-600" },
  { href: "/settings", label: "Settings", icon: Settings, color: "bg-slate-100 text-slate-700" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserDto | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    const token = getToken();
    const u = getStoredUser();
    if (!token || !u) {
      router.replace("/login");
      return;
    }
    setUser(u);
  }, [router]);

  const handleLogout = () => {
    clearAuth();
    router.replace("/login");
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300">
        Loading workspace...
      </div>
    );
  }

  const isMoreActive = ["/assistant", "/import", "/import/history", "/settings", "/admin"].includes(pathname);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      {/* Minimal Mobile Brand Strip (no hard-to-reach hamburger menu) */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200/80">
        <Link href="/dashboard" className="flex items-center gap-2.5 font-bold text-slate-900">
          <img src="/logo.png" alt="MyExpenses" className="w-7 h-7 rounded-lg" />
          <span className="text-base tracking-tight">MyExpenses</span>
        </Link>
        <Link
          href="/settings"
          className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-100 text-xs font-semibold text-slate-700"
        >
          <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[11px] uppercase">
            {user.name.slice(0, 1)}
          </span>
          <span className="max-w-[100px] truncate">{user.name}</span>
        </Link>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 bg-slate-900 text-slate-200 shrink-0 md:min-h-screen justify-between">
        <div>
          <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-800">
            <img src="/logo.png" alt="MyExpenses" className="w-9 h-9 rounded-xl bg-white p-0.5 shadow-sm" />
            <div>
              <div className="font-bold text-white leading-tight">MyExpenses</div>
              <div className="text-xs text-slate-400">Personal Finance</div>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    active
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}

            {user.role === "SuperAdmin" && (
              <Link
                href="/admin"
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  pathname === "/admin"
                    ? "bg-amber-600 text-white"
                    : "text-amber-300 hover:bg-slate-800"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                Super Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800">
          <div className="mb-3 px-2">
            <div className="text-sm font-semibold text-white truncate">{user.name}</div>
            <div className="text-xs text-slate-400 truncate">{user.email}</div>
            <span className="inline-block mt-1 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-indigo-300">
              {user.role}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-rose-300 hover:bg-slate-800 transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8 max-w-7xl w-full mx-auto">{children}</main>

      {/* Mobile Bottom Sheet ("More" Drawer) */}
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl p-5 pb-24 shadow-2xl space-y-4 animate-in slide-in-from-bottom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900">{user.name}</div>
                <div className="text-xs text-slate-500">{user.email}</div>
              </div>
              <button
                onClick={() => setMoreOpen(false)}
                className="p-2 rounded-full bg-slate-100 text-slate-600"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {moreItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl border transition ${
                      active ? "border-indigo-500 bg-indigo-50/50" : "border-slate-200 bg-white active:bg-slate-50"
                    }`}
                  >
                    <div className={`p-2 rounded-xl ${item.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-semibold text-slate-800">{item.label}</span>
                  </Link>
                );
              })}

              {user.role === "SuperAdmin" && (
                <Link
                  href="/admin"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-3 p-3.5 rounded-2xl border border-amber-200 bg-amber-50/50"
                >
                  <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-semibold text-amber-900">Super Admin</span>
                </Link>
              )}
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-rose-50 text-rose-600 font-semibold text-sm active:bg-rose-100"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur border-t border-slate-200 flex items-center justify-around px-1 py-1.5 shadow-lg">
        {mobileBottomTabs.map((tab) => {
          const Icon = tab.icon;
          const active = pathname === tab.href && !moreOpen;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              onClick={() => setMoreOpen(false)}
              className={`flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl text-[11px] font-medium transition min-w-[58px] ${
                active ? "text-indigo-600 bg-indigo-50" : "text-slate-500 active:bg-slate-100"
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${active ? "text-indigo-600" : "text-slate-500"}`} />
              <span>{tab.label}</span>
            </Link>
          );
        })}

        <button
          onClick={() => setMoreOpen(!moreOpen)}
          className={`flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl text-[11px] font-medium transition min-w-[58px] ${
            moreOpen || isMoreActive ? "text-indigo-600 bg-indigo-50" : "text-slate-500 active:bg-slate-100"
          }`}
        >
          <Grid className={`w-5 h-5 mb-0.5 ${moreOpen || isMoreActive ? "text-indigo-600" : "text-slate-500"}`} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
