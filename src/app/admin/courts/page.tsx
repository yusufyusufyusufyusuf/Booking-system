"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/fetcher";
import { formatMoney } from "@/lib/money";
import { minutesToLabel } from "@/lib/time";

interface Court {
  id: string;
  name: string;
  sport: string;
  description?: string | null;
  imageUrl?: string | null;
  hourlyPrice: number;
  openMinute: number;
  closeMinute: number;
  slotMinutes: number;
  capacity: number;
  isActive: boolean;
  sortOrder: number;
  pricingRules: PricingRule[];
}
interface PricingRule {
  id: string;
  label: string;
  dayOfWeek: number | null;
  startMinute: number;
  endMinute: number;
  multiplier: number;
}

const blank = {
  name: "",
  sport: "",
  description: "",
  imageUrl: "",
  hourlyPrice: 30,
  openMinute: 480,
  closeMinute: 1320,
  slotMinutes: 60,
  capacity: 4,
  isActive: true,
  sortOrder: 0,
};

export default function AdminCourtsPage() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setCourts(await api<Court[]>("/api/courts"));
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        ...editing,
        hourlyPrice: Number(editing.hourlyPrice),
        openMinute: Number(editing.openMinute),
        closeMinute: Number(editing.closeMinute),
        slotMinutes: Number(editing.slotMinutes),
        capacity: Number(editing.capacity),
        sortOrder: Number(editing.sortOrder),
      };
      if (editing.id) {
        await api(`/api/courts/${editing.id}`, { method: "PATCH", json: payload });
      } else {
        await api("/api/courts", { method: "POST", json: payload });
      }
      setEditing(null);
      load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this court? All its bookings will be removed.")) return;
    await api(`/api/courts/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Courts</h1>
        <button className="btn-primary" onClick={() => setEditing({ ...blank })}>
          + New court
        </button>
      </div>

      {loading ? (
        <p className="mt-6 text-slate-500">Loading…</p>
      ) : (
        <div className="mt-6 space-y-3">
          {courts.map((c) => (
            <div key={c.id} className="card p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{c.name}</span>
                    <span className="badge bg-brand-50 text-brand-700">{c.sport}</span>
                    {!c.isActive && (
                      <span className="badge bg-red-100 text-red-700">Inactive</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {formatMoney(c.hourlyPrice * 100)}/hr · {c.slotMinutes}min slots ·{" "}
                    {minutesToLabel(c.openMinute)}–{minutesToLabel(c.closeMinute)} · cap {c.capacity}
                  </p>
                  {c.pricingRules.length > 0 && (
                    <p className="mt-1 text-xs text-slate-400">
                      {c.pricingRules.length} pricing rule(s)
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button className="btn-secondary" onClick={() => setEditing({ ...c })}>
                    Edit
                  </button>
                  <button className="btn-danger" onClick={() => remove(c.id)}>
                    Delete
                  </button>
                </div>
              </div>
              <PricingRules court={c} onChange={load} />
            </div>
          ))}
        </div>
      )}

      {editing && (
        <Modal onClose={() => setEditing(null)} title={editing.id ? "Edit court" : "New court"}>
          <form onSubmit={save} className="space-y-3">
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Name">
                <input
                  className="input"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  required
                />
              </Field>
              <Field label="Sport">
                <input
                  className="input"
                  value={editing.sport}
                  onChange={(e) => setEditing({ ...editing, sport: e.target.value })}
                  placeholder="Padel, Tennis…"
                  required
                />
              </Field>
            </div>
            <Field label="Description">
              <textarea
                className="input"
                rows={2}
                value={editing.description || ""}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
            </Field>
            <Field label="Image URL">
              <input
                className="input"
                value={editing.imageUrl || ""}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                placeholder="https://…"
              />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Price/hr ($)">
                <input
                  type="number"
                  step="0.5"
                  className="input"
                  value={editing.hourlyPrice}
                  onChange={(e) => setEditing({ ...editing, hourlyPrice: e.target.value })}
                />
              </Field>
              <Field label="Slot (min)">
                <input
                  type="number"
                  className="input"
                  value={editing.slotMinutes}
                  onChange={(e) => setEditing({ ...editing, slotMinutes: e.target.value })}
                />
              </Field>
              <Field label="Capacity">
                <input
                  type="number"
                  className="input"
                  value={editing.capacity}
                  onChange={(e) => setEditing({ ...editing, capacity: e.target.value })}
                />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Opens (min from 0:00)">
                <input
                  type="number"
                  className="input"
                  value={editing.openMinute}
                  onChange={(e) => setEditing({ ...editing, openMinute: e.target.value })}
                />
              </Field>
              <Field label="Closes (min)">
                <input
                  type="number"
                  className="input"
                  value={editing.closeMinute}
                  onChange={(e) => setEditing({ ...editing, closeMinute: e.target.value })}
                />
              </Field>
              <Field label="Sort order">
                <input
                  type="number"
                  className="input"
                  value={editing.sortOrder}
                  onChange={(e) => setEditing({ ...editing, sortOrder: e.target.value })}
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              Active (visible &amp; bookable)
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Save
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function PricingRules({ court, onChange }: { court: Court; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    label: "",
    dayOfWeek: "",
    startMinute: 1020,
    endMinute: 1320,
    multiplier: 1.25,
  });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    await api(`/api/courts/${court.id}/pricing-rules`, {
      method: "POST",
      json: {
        label: form.label,
        dayOfWeek: form.dayOfWeek === "" ? null : Number(form.dayOfWeek),
        startMinute: Number(form.startMinute),
        endMinute: Number(form.endMinute),
        multiplier: Number(form.multiplier),
      },
    });
    setForm({ ...form, label: "" });
    onChange();
  }
  async function del(id: string) {
    await api(`/api/pricing-rules/${id}`, { method: "DELETE" });
    onChange();
  }

  return (
    <div className="mt-3 border-t border-slate-100 pt-3">
      <button
        className="text-xs font-medium text-brand-700 hover:underline"
        onClick={() => setOpen(!open)}
      >
        {open ? "Hide" : "Manage"} pricing rules ({court.pricingRules.length})
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {court.pricingRules.map((r) => (
            <div key={r.id} className="flex items-center justify-between text-xs text-slate-600">
              <span>
                {r.label} · {minutesToLabel(r.startMinute)}–{minutesToLabel(r.endMinute)} ·{" "}
                {r.multiplier}× {r.dayOfWeek !== null ? `(day ${r.dayOfWeek})` : "(all days)"}
              </span>
              <button className="text-red-600 hover:underline" onClick={() => del(r.id)}>
                Remove
              </button>
            </div>
          ))}
          <form onSubmit={add} className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <input
              className="input py-1 text-xs"
              placeholder="Label"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              required
            />
            <input
              className="input py-1 text-xs"
              type="number"
              placeholder="Start min"
              value={form.startMinute}
              onChange={(e) => setForm({ ...form, startMinute: Number(e.target.value) })}
            />
            <input
              className="input py-1 text-xs"
              type="number"
              placeholder="End min"
              value={form.endMinute}
              onChange={(e) => setForm({ ...form, endMinute: Number(e.target.value) })}
            />
            <input
              className="input py-1 text-xs"
              type="number"
              step="0.05"
              placeholder="×"
              value={form.multiplier}
              onChange={(e) => setForm({ ...form, multiplier: Number(e.target.value) })}
            />
            <button className="btn-secondary py-1 text-xs">Add rule</button>
          </form>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-lg font-bold text-slate-900">{title}</h2>
        {children}
      </div>
    </div>
  );
}
