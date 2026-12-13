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
  Menu,
  X,
  Wallet,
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

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserDto | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between bg-slate-900 text-white px-4 py-3 sticky top-0 z-30">
        <div className="flex items-center gap-2 font-semibold">
          <Wallet className="w-5 h-5 text-indigo-400" />
          <span>ExpenseAI</span>
        </div>
        <button onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle Menu">
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileOpen ? "block" : "hidden"
        } md:flex md:flex-col md:w-64 bg-slate-900 text-slate-200 shrink-0 md:min-h-screen justify-between`}
      >
        <div>
          <div className="hidden md:flex items-center gap-2.5 px-6 py-5 border-b border-slate-800">
            <div className="p-2 rounded-lg bg-indigo-600/20 text-indigo-400">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-white leading-tight">ExpenseAI</div>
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
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    active
                      ? "bg-indigo-600 text-white"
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
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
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
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-rose-300 hover:bg-slate-800 transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">{children}</main>
    </div>
  );
}
