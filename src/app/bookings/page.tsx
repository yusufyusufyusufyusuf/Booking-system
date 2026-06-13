import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";
import { StatusBadge } from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/bookings");

  const [settings, bookings] = await Promise.all([
    getSettings(),
    prisma.booking.findMany({
      where: { userId: session.userId },
      orderBy: { startTime: "desc" },
      include: { court: true, review: true },
    }),
  ]);

  const now = new Date();
  const upcoming = bookings.filter((b) => b.endTime >= now && b.status !== "CANCELLED");
  const past = bookings.filter((b) => b.endTime < now || b.status === "CANCELLED");

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold text-slate-900">My bookings</h1>

      <Section title="Upcoming" empty="No upcoming bookings.">
        {upcoming.map((b) => (
          <BookingRow key={b.id} booking={b} currency={settings.currency} />
        ))}
      </Section>

      <Section title="Past & cancelled" empty="Nothing here yet.">
        {past.map((b) => (
          <BookingRow key={b.id} booking={b} currency={settings.currency} />
        ))}
      </Section>
    </div>
  );
}

function Section({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: React.ReactNode[];
}) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-semibold text-slate-800">{title}</h2>
      {children.length === 0 ? (
        <p className="text-sm text-slate-500">{empty}</p>
      ) : (
        <div className="space-y-3">{children}</div>
      )}
    </section>
  );
}

function BookingRow({ booking, currency }: { booking: any; currency: string }) {
  return (
    <Link
      href={`/bookings/${booking.id}`}
      className="card flex items-center justify-between p-4 transition hover:shadow-md"
    >
      <div>
        <p className="font-semibold text-slate-900">{booking.court.name}</p>
        <p className="text-sm text-slate-500">
          {new Date(booking.startTime).toLocaleString([], {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}{" "}
          –{" "}
          {new Date(booking.endTime).toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          })}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold text-slate-700">
          {formatMoney(booking.totalCents, currency)}
        </span>
        <StatusBadge status={booking.status} paymentStatus={booking.paymentStatus} />
      </div>
    </Link>
  );
}
