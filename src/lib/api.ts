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
    throw new Error("Unauthorized");
  }

  if (!resp.ok) {
    let msg = `Request failed (${resp.status})`;
    try {
      const data = await resp.json();
      msg = data.message || data.title || msg;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }

  if (resp.status === 204) return undefined as T;
  return (await resp.json()) as T;
}

export async function downloadFile(path: string, filename: string) {
  const token = getToken();
  const resp = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!resp.ok) throw new Error("Download failed");
  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
