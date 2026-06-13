"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/fetcher";

interface BookingLite {
  id: string;
  status: string;
  paymentStatus: string;
  startTime: string;
  endTime: string;
  hasReview: boolean;
  reviewRating?: number;
  reviewComment: string;
}

export function BookingActions({
  booking,
  cancellationHours,
}: {
  booking: BookingLite;
  cancellationHours: number;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const justPaid = params.get("paid") === "1";
  const cancelled = params.get("cancelled") === "1";

  // On return from Stripe, reconcile payment in case the webhook is delayed.
  useEffect(() => {
    if (justPaid && booking.paymentStatus !== "PAID") {
      api("/api/checkout/verify", { method: "POST", json: { bookingId: booking.id } })
        .then((r: any) => {
          if (r.paid) {
            setBanner("Payment confirmed! Your booking is set. 🎉");
            router.refresh();
          }
        })
        .catch(() => {});
    } else if (justPaid) {
      setBanner("Payment confirmed! Your booking is set. 🎉");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isPast = new Date(booking.endTime) < new Date();
  const canCancel =
    booking.status !== "CANCELLED" &&
    !isPast &&
    new Date(booking.startTime).getTime() - Date.now() > cancellationHours * 3600_000;

  async function payNow() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ url: string }>("/api/checkout", {
        method: "POST",
        json: { bookingId: booking.id },
      });
      window.location.href = r.url;
    } catch (e: any) {
      setError(e.message);
      setBusy(false);
    }
  }

  async function cancel() {
    if (!confirm("Cancel this booking? Paid bookings will be refunded.")) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/api/bookings/${booking.id}`, { method: "PATCH", json: { action: "cancel" } });
      router.refresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {banner && (
        <div className="rounded-lg bg-brand-50 p-3 text-sm font-medium text-brand-700">
          {banner}
        </div>
      )}
      {cancelled && booking.paymentStatus !== "PAID" && (
        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
          Payment was cancelled. You can pay now to confirm your booking.
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex flex-wrap gap-3">
        {booking.paymentStatus === "UNPAID" && booking.status !== "CANCELLED" && (
          <button onClick={payNow} disabled={busy} className="btn-primary">
            {busy ? "…" : "Pay now"}
          </button>
        )}
        {canCancel && (
          <button onClick={cancel} disabled={busy} className="btn-danger">
            Cancel booking
          </button>
        )}
      </div>

      {/* Review form for past, paid bookings */}
      {isPast && booking.status !== "CANCELLED" && (
        <ReviewForm booking={booking} onDone={() => router.refresh()} />
      )}
    </div>
  );
}

function ReviewForm({ booking, onDone }: { booking: BookingLite; onDone: () => void }) {
  const [rating, setRating] = useState(booking.reviewRating || 0);
  const [comment, setComment] = useState(booking.reviewComment);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(booking.hasReview);

  async function submit() {
    if (rating === 0) return;
    setBusy(true);
    try {
      await api("/api/reviews", {
        method: "POST",
        json: { bookingId: booking.id, rating, comment },
      });
      setDone(true);
      onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <h3 className="text-sm font-semibold text-slate-800">
        {done ? "Your review" : "Rate your experience"}
      </h3>
      <div className="mt-2 flex gap-1 text-2xl">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            className={n <= rating ? "text-amber-400" : "text-slate-300"}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        className="input mt-2"
        rows={2}
        placeholder="Tell others about the court (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <button onClick={submit} disabled={busy || rating === 0} className="btn-secondary mt-2">
        {done ? "Update review" : "Submit review"}
      </button>
    </div>
  );
}
