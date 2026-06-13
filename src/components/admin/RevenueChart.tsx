"use client";

import { formatMoney } from "@/lib/money";

// Lightweight inline bar chart — no chart library needed.
export function RevenueChart({
  series,
  currency,
}: {
  series: { date: string; cents: number }[];
  currency: string;
}) {
  const max = Math.max(1, ...series.map((s) => s.cents));
  const total = series.reduce((a, b) => a + b.cents, 0);

  return (
    <div>
      <p className="mt-1 text-2xl font-bold text-slate-900">
        {formatMoney(total, currency)}
        <span className="ml-2 text-sm font-normal text-slate-400">in 30 days</span>
      </p>
      <div className="mt-4 flex h-32 items-end gap-1">
        {series.map((s) => (
          <div
            key={s.date}
            className="group relative flex-1 rounded-t bg-brand-500/80 transition hover:bg-brand-600"
            style={{ height: `${Math.max(2, (s.cents / max) * 100)}%` }}
          >
            <div className="pointer-events-none absolute -top-9 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-2 py-1 text-xs text-white group-hover:block">
              {s.date.slice(5)}: {formatMoney(s.cents, currency)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
