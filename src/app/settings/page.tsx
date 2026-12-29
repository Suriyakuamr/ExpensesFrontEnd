"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import {
  apiFetch,
  AiStatusDto,
  getStoredUser,
  getToken,
  GoogleStatusDto,
  setAuth,
  UserDto,
} from "@/lib/api";
import { Bot, Cloud, ArrowRight } from "lucide-react";

function SettingsPageInner() {
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [google, setGoogle] = useState<GoogleStatusDto | null>(null);
  const [aiStatus, setAiStatus] = useState<AiStatusDto | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    const u = getStoredUser();
    if (u) {
      setName(u.name);
      setEmail(u.email);
    }
    const gParam = searchParams.get("google");
    if (gParam === "connected") setMsg("Google account connected successfully.");
    if (gParam === "error") setErr(`Google OAuth error: ${searchParams.get("reason") || "unknown"}`);

    apiFetch<GoogleStatusDto>("/api/google/status").then(setGoogle).catch(() => {});
    apiFetch<AiStatusDto>("/api/ai/status").then(setAiStatus).catch(() => {});
  }, [searchParams]);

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

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your profile, security, AI model status, and Google Workspace connection
        </p>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-sm">
          {msg}
        </div>
      )}
      {err && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-sm">
          {err}
        </div>
      )}

      <form
        onSubmit={handleSaveProfile}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs"
      >
        <h2 className="font-semibold text-slate-900 dark:text-white">Profile Information</h2>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
          />
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold">
          Save Profile
        </button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs"
      >
        <h2 className="font-semibold text-slate-900 dark:text-white">Change Password</h2>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Current Password</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">New Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full h-10 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-xl px-3 text-sm"
          />
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold">
          Update Password
        </button>
      </form>

      {/* AI & Google Integration Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white text-sm">
            <Bot className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            AI Model Status
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {aiStatus?.configured
              ? `${aiStatus.provider} (${aiStatus.model})`
              : "Not configured — set AI_PROVIDER, AI_API_KEY, AI_MODEL on backend."}
          </p>
          <Link href="/assistant" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
            Open AI Assistant <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white text-sm">
            <Cloud className="w-4 h-4 text-emerald-600" />
            Google Workspace
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {google?.connected
              ? `Connected${google.googleEmail ? ` (${google.googleEmail})` : ""}`
              : google?.configured
              ? "Ready to connect"
              : "OAuth credentials not set on backend"}
          </p>
          <Link href="/google" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
            Manage Integration <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="text-sm text-slate-400">Loading settings...</div>}>
        <SettingsPageInner />
      </Suspense>
    </AppShell>
  );
}
