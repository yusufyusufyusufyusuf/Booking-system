import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { CourtCard } from "@/components/CourtCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, courts] = await Promise.all([
    getSettings(),
    prisma.court.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { reviews: { select: { rating: true } } },
      take: 6,
    }),
  ]);

  const sports = Array.from(new Set(courts.map((c) => c.sport)));

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
          <p className="mb-3 inline-flex rounded-full bg-white/15 px-3 py-1 text-sm font-medium">
            {sports.length > 0 ? sports.join(" · ") : "Multi-sport venue"}
          </p>
          <h1 className="max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            {settings.venueName}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-brand-50">{settings.tagline}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/courts" className="btn bg-white text-brand-700 hover:bg-brand-50">
              Browse &amp; book courts
            </Link>
            <Link
              href="/register"
              className="btn bg-brand-900/40 text-white ring-1 ring-inset ring-white/40 hover:bg-brand-900/60"
            >
              Create an account
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            { icon: "📅", title: "Real-time availability", body: "See open slots instantly and book in seconds." },
            { icon: "💳", title: "Secure card payments", body: "Pay online with Stripe. Cards saved for next time." },
            { icon: "🔁", title: "Flexible cancellations", body: `Free cancellation up to ${settings.cancellationHours}h before play.` },
          ].map((f) => (
            <div key={f.title} className="card p-6">
              <div className="text-3xl">{f.icon}</div>
              <h3 className="mt-3 font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Courts preview */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Our courts</h2>
          <Link href="/courts" className="text-sm font-semibold text-brand-700 hover:underline">
            View all →
          </Link>
        </div>
        {courts.length === 0 ? (
          <p className="text-slate-500">No courts have been added yet.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courts.map((c) => {
              const ratings = c.reviews.map((r) => r.rating);
              const avg = ratings.length
                ? ratings.reduce((a, b) => a + b, 0) / ratings.length
                : null;
              return (
                <CourtCard
                  key={c.id}
                  court={c}
                  avgRating={avg}
                  reviewCount={ratings.length}
                  currency={settings.currency}
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
