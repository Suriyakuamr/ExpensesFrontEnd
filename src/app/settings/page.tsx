"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch, getStoredUser, setAuth, getToken, UserDto } from "@/lib/api";

interface GoogleStatus {
  configured: boolean;
  connected: boolean;
  googleEmail?: string;
}

export default function SettingsPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [google, setGoogle] = useState<GoogleStatus | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    const u = getStoredUser();
    if (u) {
      setName(u.name);
      setEmail(u.email);
    }
    apiFetch<GoogleStatus>("/api/google/status").then(setGoogle).catch(console.error);
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      const updated = await apiFetch<UserDto>("/api/auth/profile", {
        method: "PUT",
        body: JSON.stringify({ name, email }),
      });
      const token = getToken();
      if (token) setAuth(token, updated);
      setMsg("Profile updated.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to update profile");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await apiFetch("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setMsg("Password changed successfully.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Password change failed");
    }
  };

  const handleConnectGoogle = async () => {
    setErr("");
    try {
      const res = await apiFetch<{ authUrl: string }>("/api/google/auth-url");
      window.location.href = res.authUrl;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Google OAuth not configured");
    }
  };

  const handleDisconnectGoogle = async () => {
    await apiFetch("/api/google/disconnect", { method: "DELETE" });
    setGoogle((g) => (g ? { ...g, connected: false, googleEmail: undefined } : null));
  };

  return (
    <AppShell>
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Profile &amp; Settings</h1>
          <p className="text-sm text-slate-500">Manage your account and Google Workspace OAuth connection</p>
        </div>

        {msg && <div className="p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm">{msg}</div>}
        {err && <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-sm">{err}</div>}

        <form onSubmit={handleSaveProfile} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-semibold text-slate-800">Profile Information</h2>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold">
            Save Profile
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-semibold text-slate-800">Change Password</h2>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold">
            Update Password
          </button>
        </form>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-semibold text-slate-800">Google Workspace Integration (Drive &amp; Sheets)</h2>
          <p className="text-xs text-slate-500">
            Connect your Google account via OAuth 2.0 to browse Drive spreadsheets and import them via MCP.
          </p>
          {google?.connected ? (
            <div className="flex items-center justify-between">
              <span className="text-sm text-emerald-700 font-medium">
                Connected {google.googleEmail ? `(${google.googleEmail})` : ""}
              </span>
              <button
                onClick={handleDisconnectGoogle}
                className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-600 text-sm"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={handleConnectGoogle}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
            >
              Connect Google Account
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
