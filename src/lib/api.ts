export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://expenses-backend-ajbqe9aecgg3bmbn.southindia-01.azurewebsites.net";

export interface UserDto {
  userId: number;
  name: string;
  email: string;
  role: "SuperAdmin" | "User";
  isActive: boolean;
  createdAt: string;
}

export interface CategoryDto {
  categoryId: number;
  categoryName: string;
  icon: string;
  color: string;
  isActive: boolean;
  totalSpent: number;
  transactionCount: number;
}

export interface ExpenseDto {
  expenseId: number;
  userId: number;
  categoryId: number;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  amount: number;
  expenseDate: string;
  description: string;
  paymentMethod: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryTotalDto {
  categoryId: number;
  categoryName: string;
  icon: string;
  color: string;
  total: number;
  count: number;
}

export interface DashboardOverviewDto {
  totalAllTime: number;
  totalTransactionsAllTime: number;
  todayTotal: number;
  todayCount: number;
  todayHighest: ExpenseDto | null;
  weekTotal: number;
  weekCount: number;
  monthTotal: number;
  previousMonthTotal: number;
  monthChangePercentage: number;
  averageDailyThisMonth: number;
  monthTopCategory: CategoryTotalDto | null;
  yearTotal: number;
  year: number;
  yearHighestMonth: { month: number; monthName: string; total: number; count: number } | null;
  recentTransactions: ExpenseDto[];
}

export interface AiStatusDto {
  configured: boolean;
  provider: string;
  model: string;
  endpointConfigured: string;
  mcpEnabled: boolean;
  mcpServerUrl?: string | null;
  message: string;
}

export interface AiStructuredCardMetric {
  label: string;
  value: string;
  subtext?: string | null;
}

export interface AiStructuredCard {
  title: string;
  type: "summary" | "comparison" | "categories" | "transactions";
  metrics: AiStructuredCardMetric[];
  rows?: Array<Record<string, unknown>> | null;
}

export interface ReportCategoryRowDto {
  category: string;
  totalAmount: number;
  percentage: number;
  transactionCount: number;
  averageAmount: number;
}

export interface ReportMonthlyRowDto {
  year: number;
  month: number;
  monthLabel: string;
  totalAmount: number;
  previousMonthAmount: number;
  delta: number;
  percentageChange: number;
  transactionCount: number;
}

export interface ReportPreviewDto {
  reportTitle: string;
  reportType: string;
  periodLabel: string;
  startDate?: string | null;
  endDate?: string | null;
  totalExpenses: number;
  totalTransactions: number;
  averageDailyExpense: number;
  highestExpenseCategory: string;
  highestExpenseCategoryAmount: number;
  categoryAnalysis: ReportCategoryRowDto[];
  monthlyAnalysis: ReportMonthlyRowDto[];
  sheetsIncluded: string[];
}

export interface GoogleReportExportResponse {
  success: boolean;
  spreadsheetId?: string | null;
  spreadsheetUrl?: string | null;
  fileName?: string | null;
  reportType: string;
  periodLabel: string;
  totalExpenses: number;
  totalTransactions: number;
  exportVerified: boolean;
  sheetNames: string[];
  method?: string | null;
  errorCode?: string | null;
  message?: string | null;
  fallbackAvailable: boolean;
}

export interface GoogleStatusDto {
  configured: boolean;
  connected: boolean;
  googleEmail?: string | null;
  expiresAt?: string | null;
  isExpired: boolean;
  hasRefreshToken: boolean;
  hasWriteScopes: boolean;
  configuredScopes: string[];
  message?: string | null;
}

export interface GoogleDriveFileDto {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string | null;
  size?: string | null;
  webViewLink?: string | null;
}

export interface McpStatusDto {
  configured: boolean;
  connected: boolean;
  serverUrl?: string | null;
  protocolVersion?: string | null;
  toolCount: number;
  error?: string | null;
}

export interface McpToolDto {
  name: string;
  description: string;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("et_token");
}

export function getStoredUser(): UserDto | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("et_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserDto;
  } catch {
    return null;
  }
}

export function setAuth(token: string, user: UserDto) {
  localStorage.setItem("et_token", token);
  localStorage.setItem("et_user", JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem("et_token");
  localStorage.removeItem("et_user");
}

export function formatINR(value: number, fractionDigits = 2): string {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })}`;
}

export function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const resp = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (resp.status === 401) {
    clearAuth();
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("Session expired. Please sign in again.");
  }

  if (!resp.ok) {
    let msg = `Request failed (${resp.status})`;
    try {
      const data = await resp.json();
      msg = data.message || data.title || data.error || msg;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(msg);
  }

  if (resp.status === 204) return undefined as T;
  return (await resp.json()) as T;
}

export async function downloadFile(path: string, filename: string, init: RequestInit = {}) {
  const token = getToken();
  const headers = new Headers(init.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const resp = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (resp.status === 401) {
    clearAuth();
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("Session expired. Please sign in again.");
  }
  if (!resp.ok) {
    let msg = `Download failed (${resp.status})`;
    try {
      const data = await resp.json();
      msg = data.message || data.title || msg;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }

  const disposition = resp.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const resolvedName = match?.[1] || filename;

  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = resolvedName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
