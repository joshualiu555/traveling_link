import { useCallback } from "react";
import { useAuth } from "@clerk/react";

export type ApiResult<T> = {
  ok: boolean;
  status: number;
  // The parsed response body (empty object if there wasn't one)
  data: T & { error?: string; token?: string };
  // A message that's ready to show to people, when ok is false
  error: string;
};

const MESSAGES: Record<string, string> = {
  signin: "Please sign in and try again.",
};

// Calls our API with a fresh sign-in token. Never throws: network failures and
// unexpected responses come back as { ok: false, error }.
export function useApi() {
  const { getToken } = useAuth();

  const authHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const token = await getToken().catch(() => null);
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [getToken]);

  const api = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async <T = any>(path: string, body?: unknown): Promise<ApiResult<T>> => {
      let res: Response;
      try {
        res = await fetch(path, {
          method: body === undefined ? "GET" : "POST",
          headers: {
            ...(await authHeaders()),
            ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
      } catch {
        return {
          ok: false,
          status: 0,
          data: {} as ApiResult<T>["data"],
          error: "Couldn't reach the server. Check your connection and try again.",
        };
      }

      const data = await res.json().catch(() => ({}));
      const raw = typeof data.error === "string" ? data.error : "";
      return {
        ok: res.ok,
        status: res.status,
        data,
        error: res.ok ? "" : MESSAGES[raw] ?? (raw || "Something went wrong. Please try again."),
      };
    },
    [authHeaders]
  );

  return { api, authHeaders };
}
