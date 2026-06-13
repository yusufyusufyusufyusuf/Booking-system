"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/fetcher";
import { formatMoney } from "@/lib/money";

interface Slot {
  startMinute: number;
  start: string;
  end: string;
  available: boolean;
  reason?: string;
  priceCents: number;
}

interface Props {
  court: { id: string; name: string; slotMinutes: number; currency: string };
  addOns: { id: string; name: string; priceCents: number }[];
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function BookingWidget({ court, addOns }: Props) {
  const [date, setDate] = useState(todayKey());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<number[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [code, setCode] = useState("");
  const [discount, setDiscount] = useState<{ valid: boolean; discountCents: number; reason?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSelected([]);
    setDiscount(null);
    api<{ slots: Slot[] }>(`/api/courts/${court.id}/availability?date=${date}`)
      .then((d) => active && setSlots(d.slots))
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [date, court.id]);

  function toggleSlot(minute: number) {
    setError(null);
    setDiscount(null);
    setSelected((prev) =>
      prev.includes(minute) ? prev.filter((m) => m !== minute) : [...prev, minute].sort((a, b) => a - b)
    );
  }

  // Selection must be contiguous to form a single booking.
  const contiguous = useMemo(() => {
    if (selected.length === 0) return false;
    for (let i = 1; i < selected.length; i++) {
      if (selected[i] - selected[i - 1] !== court.slotMinutes) return false;
    }
    return true;
  }, [selected, court.slotMinutes]);

  const subtotalCents = useMemo(
    () => selected.reduce((sum, m) => sum + (slots.find((s) => s.startMinute === m)?.priceCents || 0), 0),
    [selected, slots]
  );
  const addOnsCents = useMemo(
    () =>
      Object.entries(quantities).reduce((sum, [id, qty]) => {
        const a = addOns.find((x) => x.id === id);
        return sum + (a ? a.priceCents * qty : 0);
      }, 0),
    [quantities, addOns]
  );
  const discountCents = discount?.valid ? discount.discountCents : 0;
  const totalCents = Math.max(0, subtotalCents - discountCents) + addOnsCents;

  async function applyCode() {
    if (!code.trim()) return;
    try {
      const result = await api<{ valid: boolean; discountCents: number; reason?: string }>(
        "/api/discounts/validate",
        { method: "POST", json: { code: code.trim(), subtotalCents } }
      );
      setDiscount(result);
    } catch (e: any) {
      setDiscount({ valid: false, discountCents: 0, reason: e.message });
    }
  }

  async function book() {
    setError(null);
    if (!contiguous) {
      setError("Please select one continuous block of time.");
      return;
    }
    setSubmitting(true);
    try {
      const startIso = slots.find((s) => s.startMinute === selected[0])!.start;
      const addOnList = Object.entries(quantities)
        .filter(([, q]) => q > 0)
        .map(([addOnId, quantity]) => ({ addOnId, quantity }));

      const booking = await api<{ id: string }>("/api/bookings", {
        method: "POST",
        json: {
          courtId: court.id,
          start: startIso,
          slots: selected.length,
          addOns: addOnList,
          discountCode: discount?.valid ? code.trim() : undefined,
        },
      });

      const checkout = await api<{ url: string }>("/api/checkout", {
        method: "POST",
        json: { bookingId: booking.id },
      });

      window.location.href = checkout.url;
    } catch (e: any) {
      setError(e.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="card p-5">
      <h2 className="text-lg font-bold text-slate-900">Book this court</h2>

      <label className="label mt-4">Date</label>
      <input
        type="date"
        className="input"
        value={date}
        min={todayKey()}
        onChange={(e) => setDate(e.target.value)}
      />

      <label className="label mt-4">Time slots</label>
      {loading ? (
        <p className="text-sm text-slate-400">Loading availability…</p>
      ) : slots.length === 0 ? (
        <p className="text-sm text-slate-400">No slots available.</p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {slots.map((s) => {
            const isSelected = selected.includes(s.startMinute);
            const label = new Date(s.start).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            });
            return (
              <button
                key={s.startMinute}
                disabled={!s.available}
                onClick={() => toggleSlot(s.startMinute)}
                className={`rounded-lg border px-1 py-2 text-xs font-medium transition ${
                  isSelected
                    ? "border-brand-600 bg-brand-600 text-white"
                    : s.available
                    ? "border-slate-200 bg-white text-slate-700 hover:border-brand-400"
                    : "cursor-not-allowed border-slate-100 bg-slate-100 text-slate-300 line-through"
                }`}
                title={s.available ? formatMoney(s.priceCents, court.currency) : s.reason}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {addOns.length > 0 && (
        <>
          <label className="label mt-5">Add-ons</label>
          <div className="space-y-2">
            {addOns.map((a) => (
              <div key={a.id} className="flex items-center justify-between text-sm">
                <span className="text-slate-700">
                  {a.name}{" "}
                  <span className="text-slate-400">{formatMoney(a.priceCents, court.currency)}</span>
                </span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={quantities[a.id] || 0}
                  onChange={(e) =>
                    setQuantities((q) => ({ ...q, [a.id]: Math.max(0, Number(e.target.value)) }))
                  }
                  className="input w-16 py-1 text-center"
                />
              </div>
            ))}
          </div>
        </>
      )}

      <label className="label mt-5">Discount code</label>
      <div className="flex gap-2">
        <input
          className="input"
          placeholder="e.g. WELCOME10"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <button className="btn-secondary" onClick={applyCode} type="button" disabled={subtotalCents === 0}>
          Apply
        </button>
      </div>
      {discount && (
        <p className={`mt-1 text-xs ${discount.valid ? "text-brand-600" : "text-red-600"}`}>
          {discount.valid
            ? `Applied! −${formatMoney(discount.discountCents, court.currency)}`
            : discount.reason}
        </p>
      )}

      {/* Summary */}
      <div className="mt-5 space-y-1 border-t border-slate-100 pt-4 text-sm">
        <Row label={`Court (${selected.length} × ${court.slotMinutes}min)`} value={formatMoney(subtotalCents, court.currency)} />
        {addOnsCents > 0 && <Row label="Add-ons" value={formatMoney(addOnsCents, court.currency)} />}
        {discountCents > 0 && (
          <Row label="Discount" value={`−${formatMoney(discountCents, court.currency)}`} accent />
        )}
        <div className="flex justify-between pt-2 text-base font-bold text-slate-900">
          <span>Total</span>
          <span>{formatMoney(totalCents, court.currency)}</span>
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <button
        className="btn-primary mt-4 w-full"
        onClick={book}
        disabled={submitting || selected.length === 0}
      >
        {submitting ? "Processing…" : `Book & Pay ${formatMoney(totalCents, court.currency)}`}
      </button>
      <p className="mt-2 text-center text-xs text-slate-400">
        Select one continuous block of time.
      </p>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-slate-500">{label}</span>
      <span className={accent ? "text-brand-600" : "text-slate-700"}>{value}</span>
    </div>
  );
}
