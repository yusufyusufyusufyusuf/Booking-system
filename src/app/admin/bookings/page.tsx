"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/fetcher";
import { formatMoney } from "@/lib/money";
import { StatusBadge } from "@/components/StatusBadge";

interface Booking {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  paymentStatus: string;
  totalCents: number;
  court: { name: string; sport: string };
  user: { name: string; email: string };
}

const statuses = ["", "PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"];

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const q = status ? `?status=${status}` : "";
    setBookings(await api<Booking[]>(`/api/admin/bookings${q}`));
    setLoading(false);
  }
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  async function cancel(id: string) {
    if (!confirm("Cancel this booking (admin override)? Paid bookings are refunded.")) return;
    await api(`/api/bookings/${id}`, { method: "PATCH", json: { action: "cancel" } });
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Bookings</h1>
        <select className="input w-44" value={status} onChange={(e) => setStatus(e.target.value)}>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s || "All statuses"}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 overflow-x-auto card">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Customer</th>
              <th className="p-3">Court</th>
              <th className="p-3">When</th>
              <th className="p-3">Total</th>
              <th className="p-3">Status</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            ) : bookings.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-400">
                  No bookings.
                </td>
              </tr>
            ) : (
              bookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="p-3">
                    <div className="font-medium text-slate-800">{b.user.name}</div>
                    <div className="text-xs text-slate-400">{b.user.email}</div>
                  </td>
                  <td className="p-3 text-slate-600">{b.court.name}</td>
                  <td className="p-3 text-slate-600">
                    {new Date(b.startTime).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="p-3 font-medium text-slate-700">{formatMoney(b.totalCents)}</td>
                  <td className="p-3">
                    <StatusBadge status={b.status} paymentStatus={b.paymentStatus} />
                  </td>
                  <td className="p-3 text-right">
                    {b.status !== "CANCELLED" && (
                      <button
                        onClick={() => cancel(b.id)}
                        className="text-xs font-medium text-red-600 hover:underline"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
