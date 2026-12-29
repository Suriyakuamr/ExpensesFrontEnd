"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import {
  apiFetch,
  GoogleDriveFileDto,
  GoogleStatusDto,
  McpStatusDto,
  McpToolDto,
} from "@/lib/api";
import {
  Cloud,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Server,
  Wrench,
  FileSpreadsheet,
  Unlink,
} from "lucide-react";

function GoogleIntegrationInner() {
  const searchParams = useSearchParams();
  const [google, setGoogle] = useState<GoogleStatusDto | null>(null);
  const [mcp, setMcp] = useState<McpStatusDto | null>(null);
  const [mcpTools, setMcpTools] = useState<McpToolDto[]>([]);
  const [driveFiles, setDriveFiles] = useState<GoogleDriveFileDto[]>([]);
  const [driveError, setDriveError] = useState("");
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setDriveError("");
    try {
      const [g, m] = await Promise.all([
        apiFetch<GoogleStatusDto>("/api/google/status"),
        apiFetch<McpStatusDto>("/api/mcp/status"),
      ]);
      setGoogle(g);
      setMcp(m);

      if (m.connected) {
        apiFetch<McpToolDto[]>("/api/mcp/tools").then(setMcpTools).catch(() => {});
      }
      if (g.connected) {
        apiFetch<GoogleDriveFileDto[]>("/api/google/drive/files")
          .then(setDriveFiles)
          .catch((e) => setDriveError(e instanceof Error ? e.message : "Failed to load Drive files"));
      } else {
        setDriveFiles([]);
      }
    } catch (err) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Failed to check integration status" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const gParam = searchParams.get("google");
    const reason = searchParams.get("reason");
    if (gParam === "connected") {
      setBanner({ type: "ok", text: "Google account connected successfully with Drive & Sheets scopes." });
    } else if (gParam === "error") {
      setBanner({ type: "err", text: `Google OAuth failed (${reason || "unknown error"}).` });
    }
    loadAll();
  }, [searchParams, loadAll]);

  const handleConnect = async () => {
    setBanner(null);
    try {
      const res = await apiFetch<{ authUrl: string }>("/api/google/auth-url");
      window.location.href = res.authUrl;
    } catch (err) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Google OAuth is not configured on the backend.",
      });
    }
  };

  const handleDisconnect = async () => {
    try {
      await apiFetch("/api/google/disconnect", { method: "DELETE" });
      setBanner({ type: "ok", text: "Google account disconnected." });
      await loadAll();
    } catch (err) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Failed to disconnect" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Google Integration &amp; MCP</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage Google Workspace OAuth, Drive spreadsheets, and live MCP server tools
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Status
        </button>
      </div>

      {banner && (
        <div
          className={`p-4 rounded-2xl border text-sm flex items-start gap-2.5 ${
            banner.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-200"
              : "bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-200"
          }`}
        >
          {banner.type === "ok" ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Google OAuth Status Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <Cloud className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">Google Workspace OAuth</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Drive, Sheets &amp; Slides export</p>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                google?.connected
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {google?.connected ? "Connected" : "Not Connected"}
            </span>
          </div>

          {google && (
            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3.5">
              <div className="flex justify-between gap-2">
                <span>OAuth Configured</span>
                <span className="font-semibold">{google.configured ? "Yes" : "Missing ClientId / Secret"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Google Account</span>
                <span className="font-semibold">{google.googleEmail || "—"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Token Expiry</span>
                <span className="font-semibold tabular-nums">
                  {google.expiresAt ? new Date(google.expiresAt).toLocaleString() : "—"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Auto Refresh Token</span>
                <span className="font-semibold">{google.hasRefreshToken ? "Available" : "—"}</span>
              </div>
            </div>
          )}

          {google?.message && (
            <p className="text-xs text-slate-500 dark:text-slate-400">{google.message}</p>
          )}

          <div className="flex flex-wrap gap-2">
            {google?.connected ? (
              <>
                <button
                  type="button"
                  onClick={handleConnect}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                >
                  Reconnect &amp; Refresh Scopes
                </button>
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  Disconnect
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleConnect}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Connect Google Account
              </button>
            )}
          </div>
        </div>

        {/* MCP Server Status Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">MCP Server Status</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Model Context Protocol tool discovery</p>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                mcp?.connected
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                  : mcp?.configured
                  ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {mcp?.connected ? "Online" : mcp?.configured ? "Unreachable" : "Not Set"}
            </span>
          </div>

          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3.5">
            <div className="flex justify-between gap-2">
              <span>Server URL</span>
              <span className="font-mono truncate max-w-[220px]">{mcp?.serverUrl || "Set MCP_SERVER_URL"}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Protocol Version</span>
              <span className="font-semibold">{mcp?.protocolVersion || "—"}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Discovered Tools</span>
              <span className="font-semibold tabular-nums">{mcp?.toolCount ?? 0}</span>
            </div>
          </div>

          {mcp?.error && (
            <p className="text-xs text-amber-700 dark:text-amber-300">{mcp.error}</p>
          )}

          {mcpTools.length > 0 && (
            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
              {mcpTools.map((t) => (
                <div key={t.name} className="text-xs rounded-lg border border-slate-100 dark:border-slate-800 px-3 py-2">
                  <div className="font-mono font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                    <Wrench className="w-3 h-3" />
                    {t.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{t.description}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Google Drive Spreadsheets */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
        <h2 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          Google Drive Spreadsheets
        </h2>
        {driveError && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{driveError}</p>
        )}
        {!google?.connected ? (
          <p className="text-xs text-slate-400">Connect your Google account above to view Drive Excel and Google Sheets files.</p>
        ) : driveFiles.length === 0 ? (
          <p className="text-xs text-slate-400">No spreadsheets found in your authorized Google Drive.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {driveFiles.map((f) => (
              <div key={f.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 dark:text-white truncate">{f.name}</div>
                  <div className="text-[11px] text-slate-400">
                    {f.modifiedTime ? new Date(f.modifiedTime).toLocaleString() : ""}
                  </div>
                </div>
                {f.webViewLink && (
                  <a
                    href={f.webViewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
                  >
                    Open
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function GoogleIntegrationPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="text-sm text-slate-400">Loading integration status...</div>}>
        <GoogleIntegrationInner />
      </Suspense>
    </AppShell>
  );
}
