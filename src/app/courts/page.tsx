import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { CourtCard } from "@/components/CourtCard";

export const dynamic = "force-dynamic";

export default async function CourtsPage({
  searchParams,
}: {
  searchParams: { sport?: string };
}) {
  const [settings, courts] = await Promise.all([
    getSettings(),
    prisma.court.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { reviews: { select: { rating: true } } },
    }),
  ]);

  const sports = Array.from(new Set(courts.map((c) => c.sport)));
  const filter = searchParams.sport;
  const visible = filter ? courts.filter((c) => c.sport === filter) : courts;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-900">Book a court</h1>
      <p className="mt-1 text-slate-500">Pick a court, choose a time, and pay online.</p>

      {sports.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-2">
          <a
            href="/courts"
            className={`badge ${!filter ? "bg-brand-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}
          >
            All
          </a>
          {sports.map((s) => (
            <a
              key={s}
              href={`/courts?sport=${encodeURIComponent(s)}`}
              className={`badge ${filter === s ? "bg-brand-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}
            >
              {s}
            </a>
          ))}
        </div>
      )}

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((c) => {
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
      {visible.length === 0 && (
        <p className="mt-10 text-center text-slate-500">No courts found.</p>
      )}
    </div>
  );
}
