import Link from "next/link";
import type { Court } from "@prisma/client";
import { formatMoney } from "@/lib/money";

export function CourtCard({
  court,
  avgRating,
  reviewCount,
  currency,
}: {
  court: Court;
  avgRating: number | null;
  reviewCount: number;
  currency: string;
}) {
  return (
    <Link href={`/courts/${court.id}`} className="card group overflow-hidden transition hover:shadow-md">
      <div
        className="h-44 bg-slate-200 bg-cover bg-center"
        style={court.imageUrl ? { backgroundImage: `url(${court.imageUrl})` } : undefined}
      >
        {!court.isActive && (
          <span className="m-2 inline-block rounded bg-red-600 px-2 py-0.5 text-xs font-semibold text-white">
            Inactive
          </span>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-center justify-between">
          <span className="badge bg-brand-50 text-brand-700">{court.sport}</span>
          {avgRating !== null && (
            <span className="text-sm text-amber-500">
              ★ {avgRating.toFixed(1)}{" "}
              <span className="text-slate-400">({reviewCount})</span>
            </span>
          )}
        </div>
        <h3 className="mt-2 font-semibold text-slate-900 group-hover:text-brand-700">
          {court.name}
        </h3>
        {court.description && (
          <p className="mt-1 line-clamp-2 text-sm text-slate-500">{court.description}</p>
        )}
        <p className="mt-3 text-sm font-medium text-slate-700">
          From {formatMoney(court.hourlyPrice * 100, currency)}
          <span className="text-slate-400"> / hour</span>
        </p>
      </div>
    </Link>
  );
}
