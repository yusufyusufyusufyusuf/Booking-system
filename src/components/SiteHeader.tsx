import Link from "next/link";
import type { SessionPayload } from "@/lib/auth";
import { LogoutButton } from "./LogoutButton";

export function SiteHeader({
  venueName,
  session,
}: {
  venueName: string;
  session: SessionPayload | null;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">
            🏟️
          </span>
          <span>{venueName}</span>
        </Link>

        <nav className="flex items-center gap-1 text-sm font-medium text-slate-600">
          <Link href="/courts" className="rounded-lg px-3 py-2 hover:bg-slate-100">
            Courts
          </Link>
          {session && (
            <Link href="/bookings" className="rounded-lg px-3 py-2 hover:bg-slate-100">
              My Bookings
            </Link>
          )}
          {session?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="rounded-lg px-3 py-2 text-brand-700 hover:bg-brand-50"
            >
              Admin
            </Link>
          )}
          {session ? (
            <div className="flex items-center gap-2 pl-2">
              <span className="hidden text-slate-500 sm:inline">{session.name}</span>
              <LogoutButton />
            </div>
          ) : (
            <div className="flex items-center gap-2 pl-2">
              <Link href="/login" className="btn-secondary">
                Log in
              </Link>
              <Link href="/register" className="btn-primary">
                Sign up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
