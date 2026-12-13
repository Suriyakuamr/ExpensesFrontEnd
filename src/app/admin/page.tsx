"use client";

import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch, UserDto } from "@/lib/api";
import { ShieldCheck, UserPlus } from "lucide-react";

interface PlatformStats {
  totalUsers: number;
  activeUsers: number;
  totalExpenses: number;
  totalExpenseAmount: number;
  totalImports: number;
  totalCategories: number;
}

interface SystemSetting {
  settingKey: string;
  settingValue: string;
}

export default function AdminPage() {
  const [users, setUsers] = useState<UserDto[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [settings, setSettings] = useState<SystemSetting[]>([]);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"User" | "SuperAdmin">("User");
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    const [u, s, st] = await Promise.all([
      apiFetch<UserDto[]>("/api/admin/users"),
      apiFetch<PlatformStats>("/api/admin/stats"),
      apiFetch<SystemSetting[]>("/api/admin/settings"),
    ]);
    setUsers(u);
    setStats(s);
    setSettings(st);
  }, []);

  useEffect(() => {
    loadAll().catch((e) => setError(e instanceof Error ? e.message : "Admin access required"));
  }, [loadAll]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await apiFetch("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({ name: newName, email: newEmail, password: newPassword, role: newRole }),
      });
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      await loadAll();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create user");
    }
  };

  const toggleActive = async (u: UserDto) => {
    await apiFetch(`/api/admin/users/${u.userId}/status`, {
      method: "PUT",
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    await loadAll();
  };

  const changeRole = async (u: UserDto, role: string) => {
    await apiFetch(`/api/admin/users/${u.userId}/role`, {
      method: "PUT",
      body: JSON.stringify({ role }),
    });
    await loadAll();
  };

  const updateSetting = async (key: string, val: string) => {
    await apiFetch("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify({ settingKey: key, settingValue: val }),
    });
    await loadAll();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-amber-600" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Super Admin Console</h1>
            <p className="text-sm text-slate-500">Manage users, roles, platform statistics, and system settings</p>
          </div>
        </div>

        {error && <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-sm">{error}</div>}

        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white rounded-xl border p-4">
              <div className="text-xs text-slate-500">Total Users</div>
              <div className="text-xl font-bold">{stats.totalUsers}</div>
            </div>
            <div className="bg-white rounded-xl border p-4">
              <div className="text-xs text-slate-500">Active Users</div>
              <div className="text-xl font-bold text-emerald-600">{stats.activeUsers}</div>
            </div>
            <div className="bg-white rounded-xl border p-4">
              <div className="text-xs text-slate-500">Expenses</div>
              <div className="text-xl font-bold">{stats.totalExpenses}</div>
            </div>
            <div className="bg-white rounded-xl border p-4">
              <div className="text-xs text-slate-500">Total Volume</div>
              <div className="text-xl font-bold">₹{stats.totalExpenseAmount.toLocaleString("en-IN")}</div>
            </div>
            <div className="bg-white rounded-xl border p-4">
              <div className="text-xs text-slate-500">Imports</div>
              <div className="text-xl font-bold">{stats.totalImports}</div>
            </div>
            <div className="bg-white rounded-xl border p-4">
              <div className="text-xs text-slate-500">Categories</div>
              <div className="text-xl font-bold">{stats.totalCategories}</div>
            </div>
          </div>
        )}

        <form onSubmit={handleCreateUser} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <UserPlus className="w-4 h-4 text-indigo-600" />
            Create User Account
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <input
              type="text"
              required
              placeholder="Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as "User" | "SuperAdmin")}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="User">User</option>
              <option value="SuperAdmin">SuperAdmin</option>
            </select>
            <button type="submit" className="bg-indigo-600 text-white rounded-lg px-4 py-2 text-sm font-semibold">
              Create
            </button>
          </div>
        </form>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b text-xs text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.userId}>
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3 text-slate-500">{u.email}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => changeRole(u, e.target.value)}
                      className="border border-slate-300 rounded px-2 py-1 text-xs"
                    >
                      <option value="User">User</option>
                      <option value="SuperAdmin">SuperAdmin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        u.isActive ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {u.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggleActive(u)}
                      className="text-xs px-3 py-1 rounded border border-slate-300 hover:bg-slate-50"
                    >
                      {u.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-semibold text-slate-800">System Settings</h2>
          <div className="space-y-2">
            {settings.map((s) => (
              <div key={s.settingKey} className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2">
                <span className="text-sm font-medium text-slate-700">{s.settingKey}</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    defaultValue={s.settingValue}
                    onBlur={(e) => {
                      if (e.target.value !== s.settingValue) updateSetting(s.settingKey, e.target.value);
                    }}
                    className="border border-slate-300 rounded px-2.5 py-1 text-sm"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
