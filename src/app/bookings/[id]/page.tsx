import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";
import { StatusBadge } from "@/components/StatusBadge";
import { BookingActions } from "@/components/BookingActions";

export const dynamic = "force-dynamic";

export default async function BookingDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getSession();
  if (!session) redirect(`/login?next=/bookings/${params.id}`);

  const [settings, booking] = await Promise.all([
    getSettings(),
    prisma.booking.findUnique({
      where: { id: params.id },
      include: { court: true, addOns: { include: { addOn: true } }, review: true },
    }),
  ]);

  if (!booking || (booking.userId !== session.userId && session.role !== "ADMIN")) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/bookings" className="text-sm text-slate-500 hover:underline">
        ← My bookings
      </Link>

      <div className="card mt-4 overflow-hidden">
        <div className="border-b border-slate-100 bg-slate-50 p-6">
          <div className="flex items-start justify-between">
            <div>
              <span className="badge bg-brand-50 text-brand-700">{booking.court.sport}</span>
              <h1 className="mt-2 text-2xl font-bold text-slate-900">{booking.court.name}</h1>
              <p className="mt-1 text-slate-600">
                {new Date(booking.startTime).toLocaleString([], {
                  weekday: "long",
                  month: "long",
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
            <StatusBadge status={booking.status} paymentStatus={booking.paymentStatus} />
          </div>
        </div>

        <div className="space-y-2 p-6 text-sm">
          <Row label="Court time" value={formatMoney(booking.subtotalCents, settings.currency)} />
          {booking.addOns.map((a) => (
            <Row
              key={a.id}
              label={`${a.addOn.name} × ${a.quantity}`}
              value={formatMoney(a.priceCents * a.quantity, settings.currency)}
            />
          ))}
          {booking.discountCents > 0 && (
            <Row
              label="Discount"
              value={`−${formatMoney(booking.discountCents, settings.currency)}`}
            />
          )}
          <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-slate-900">
            <span>Total</span>
            <span>{formatMoney(booking.totalCents, settings.currency)}</span>
          </div>
          {booking.notes && (
            <p className="pt-2 text-slate-500">
              <span className="font-medium">Notes:</span> {booking.notes}
            </p>
          )}
        </div>

        <div className="border-t border-slate-100 p-6">
          <BookingActions
            booking={{
              id: booking.id,
              status: booking.status,
              paymentStatus: booking.paymentStatus,
              startTime: booking.startTime.toISOString(),
              endTime: booking.endTime.toISOString(),
              hasReview: !!booking.review,
              reviewRating: booking.review?.rating,
              reviewComment: booking.review?.comment || "",
            }}
            cancellationHours={settings.cancellationHours}
          />
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-slate-500">{label}</span>
      <span className="text-slate-700">{value}</span>
    </div>
  );
}
