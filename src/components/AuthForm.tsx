"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/fetcher";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/bookings";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const url = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const user = await api<{ role: string }>(url, { method: "POST", json: payload });
      router.push(user.role === "ADMIN" ? "/admin" : next);
      router.refresh();
    } catch (e: any) {
      setError(e.message);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      {mode === "register" && (
        <div>
          <label className="label">Full name</label>
          <input name="name" required minLength={2} className="input" placeholder="Jane Doe" />
        </div>
      )}
      <div>
        <label className="label">Email</label>
        <input name="email" type="email" required className="input" placeholder="you@example.com" />
      </div>
      {mode === "register" && (
        <div>
          <label className="label">Phone (optional)</label>
          <input name="phone" className="input" placeholder="+1 555 0100" />
        </div>
      )}
      <div>
        <label className="label">Password</label>
        <input
          name="password"
          type="password"
          required
          minLength={mode === "register" ? 8 : 1}
          className="input"
          placeholder="••••••••"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
      </button>

      <p className="text-center text-sm text-slate-500">
        {mode === "login" ? (
          <>
            No account?{" "}
            <Link href="/register" className="font-semibold text-brand-700 hover:underline">
              Sign up
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-brand-700 hover:underline">
              Log in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
