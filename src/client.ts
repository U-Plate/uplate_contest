import { getAuth } from "firebase/auth";
import "./firebase.js";
import { API_BASE_URL } from "./config";


async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });

  if (!res.ok) {
    if (res.status === 409) {
      throw Object.assign(new Error("Entry belongs to another account"), { code: "contest/account-conflict" });
    }
    const body = await res.text().catch(() => "");
    throw new Error(
      `API ${options?.method ?? "GET"} ${path} failed (${res.status}): ${body}`,
    );
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  get: <T>(path: string) => request<T>(path),

  postAuthenticated: async <T>(path: string, body: unknown): Promise<T> => {
    const user = getAuth().currentUser;
    if (!user) throw new Error("Please sign in first.");
    const send = async (refresh: boolean) => request<T>(path, {
      method: "POST", body: JSON.stringify(body),
      headers: { Authorization: `Bearer ${await user.getIdToken(refresh)}` },
    });
    try {
      return await send(false);
    } catch (error) {
      if (error instanceof Error && error.message.includes("(401)")) return send(true);
      throw error;
    }
  },

  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body) }),
};
