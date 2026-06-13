import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";
import { isStripeConfigured } from "@/lib/stripe";
import { RevenueChart } from "@/components/admin/RevenueChart";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const settings = await getSettings();
  const now = new Date();
  const last30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [totalBookings, upcoming, paidAgg, courts, users, recent, paid30] = await Promise.all([
    prisma.booking.count(),
    prisma.booking.count({ where: { startTime: { gte: now }, status: { not: "CANCELLED" } } }),
    prisma.booking.aggregate({ _sum: { totalCents: true }, where: { paymentStatus: "PAID" } }),
    prisma.court.count(),
    prisma.user.count(),
    prisma.booking.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { court: { select: { name: true } }, user: { select: { name: true } } },
    }),
    prisma.booking.findMany({
      where: { createdAt: { gte: last30 }, paymentStatus: "PAID" },
      select: { createdAt: true, totalCents: true },
    }),
  ]);

  const byDay = new Map<string, number>();
  for (const b of paid30) {
    const key = b.createdAt.toISOString().slice(0, 10);
    byDay.set(key, (byDay.get(key) || 0) + b.totalCents);
  }
  const series = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now.getTime() - (29 - i) * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    return { date: key, cents: byDay.get(key) || 0 };
  });

  const stats = [
    { label: "Revenue (paid)", value: formatMoney(paidAgg._sum.totalCents || 0, settings.currency) },
    { label: "Total bookings", value: totalBookings },
    { label: "Upcoming", value: upcoming },
    { label: "Courts", value: courts },
    { label: "Members", value: users },
  ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <span
          className={`badge ${isStripeConfigured ? "bg-brand-100 text-brand-700" : "bg-amber-100 text-amber-700"}`}
        >
          {isStripeConfigured ? "Stripe live" : "Stripe mock mode"}
        </span>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="card p-4">
            <p className="text-xs text-slate-500">{s.label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 card p-5">
        <h2 className="text-sm font-semibold text-slate-700">Revenue — last 30 days</h2>
        <RevenueChart series={series} currency={settings.currency} />
      </div>

      <div className="mt-6 card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Recent bookings</h2>
          <Link href="/admin/bookings" className="text-sm text-brand-700 hover:underline">
            View all →
          </Link>
        </div>
        <div className="mt-3 divide-y divide-slate-100">
          {recent.length === 0 && <p className="py-4 text-sm text-slate-500">No bookings yet.</p>}
          {recent.map((b) => (
            <div key={b.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <span className="font-medium text-slate-800">{b.user.name}</span>
                <span className="text-slate-400"> · {b.court.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-slate-500">
                  {new Date(b.startTime).toLocaleDateString()}
                </span>
                <span className="font-medium text-slate-700">
                  {formatMoney(b.totalCents, settings.currency)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
