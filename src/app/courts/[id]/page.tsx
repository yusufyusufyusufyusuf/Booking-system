import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { minutesToLabel } from "@/lib/time";
import { BookingWidget } from "@/components/BookingWidget";

export const dynamic = "force-dynamic";

export default async function CourtDetailPage({ params }: { params: { id: string } }) {
  const [court, settings, session, addOns] = await Promise.all([
    prisma.court.findUnique({
      where: { id: params.id },
      include: {
        pricingRules: true,
        reviews: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
      },
    }),
    getSettings(),
    getSession(),
    prisma.addOn.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  if (!court || !court.isActive) notFound();

  const ratings = court.reviews.map((r) => r.rating);
  const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/courts" className="text-sm text-slate-500 hover:underline">
        ← All courts
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-5">
        {/* Left: details */}
        <div className="lg:col-span-3">
          <div
            className="h-64 rounded-xl bg-slate-200 bg-cover bg-center"
            style={court.imageUrl ? { backgroundImage: `url(${court.imageUrl})` } : undefined}
          />
          <div className="mt-5 flex items-center gap-3">
            <span className="badge bg-brand-50 text-brand-700">{court.sport}</span>
            {avg !== null && (
              <span className="text-sm text-amber-500">
                ★ {avg.toFixed(1)} <span className="text-slate-400">({ratings.length})</span>
              </span>
            )}
          </div>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">{court.name}</h1>
          {court.description && <p className="mt-2 text-slate-600">{court.description}</p>}

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat label="Base price" value={`${formatMoney(court.hourlyPrice * 100, settings.currency)}/hr`} />
            <Stat label="Slot length" value={`${court.slotMinutes} min`} />
            <Stat label="Capacity" value={`${court.capacity} players`} />
            <Stat
              label="Open hours"
              value={`${minutesToLabel(court.openMinute)}–${minutesToLabel(court.closeMinute)}`}
            />
          </dl>

          {court.pricingRules.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-semibold text-slate-700">Pricing notes</h2>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">
                {court.pricingRules.map((r) => (
                  <li key={r.id}>
                    • <span className="font-medium">{r.label}</span>:{" "}
                    {minutesToLabel(r.startMinute)}–{minutesToLabel(r.endMinute)} ·{" "}
                    {r.multiplier}× price
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Reviews */}
          <div className="mt-8">
            <h2 className="text-lg font-semibold text-slate-900">Reviews</h2>
            {court.reviews.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No reviews yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {court.reviews.map((r) => (
                  <li key={r.id} className="card p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-800">{r.user.name}</span>
                      <span className="text-amber-500">{"★".repeat(r.rating)}</span>
                    </div>
                    {r.comment && <p className="mt-1 text-sm text-slate-600">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right: booking widget */}
        <div className="lg:col-span-2">
          <div className="sticky top-20">
            {session ? (
              <BookingWidget
                court={{
                  id: court.id,
                  name: court.name,
                  slotMinutes: court.slotMinutes,
                  currency: settings.currency,
                }}
                addOns={addOns.map((a) => ({
                  id: a.id,
                  name: a.name,
                  priceCents: a.priceCents,
                }))}
              />
            ) : (
              <div className="card p-6 text-center">
                <p className="text-slate-600">Please log in to book this court.</p>
                <Link
                  href={`/login?next=/courts/${court.id}`}
                  className="btn-primary mt-4 w-full"
                >
                  Log in to book
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-3">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-slate-900">{value}</dd>
    </div>
  );
}
