"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface ImportHistoryItem {
  importId: number;
  fileName: string;
  importedAt: string;
  totalRecords: number;
  successfulRecords: number;
  failedRecords: number;
  importStatus: string;
}

export default function ImportHistoryPage() {
  const [items, setItems] = useState<ImportHistoryItem[]>([]);

  useEffect(() => {
    apiFetch<ImportHistoryItem[]>("/api/import/history")
      .then(setItems)
      .catch(console.error);
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Import History</h1>
          <p className="text-sm text-slate-500">Audit trail of your Excel and Google Sheets imports</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b text-xs text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">File Name</th>
                <th className="px-4 py-3">Imported At</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Saved</th>
                <th className="px-4 py-3 text-right">Skipped/Failed</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((i) => (
                <tr key={i.importId} className="hover:bg-slate-50">
                  <td className="px-4 py-3">#{i.importId}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{i.fileName}</td>
                  <td className="px-4 py-3 text-slate-500">{new Date(i.importedAt).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">{i.totalRecords}</td>
                  <td className="px-4 py-3 text-right text-emerald-600 font-semibold">{i.successfulRecords}</td>
                  <td className="px-4 py-3 text-right text-rose-600">{i.failedRecords}</td>
                  <td className="px-4 py-3">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                      {i.importStatus}
                    </span>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No imports recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
