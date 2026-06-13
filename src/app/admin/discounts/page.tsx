"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/fetcher";
import { formatMoney } from "@/lib/money";
import { Modal, Field } from "@/components/admin/ui";

interface Discount {
  id: string;
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
}

export default function AdminDiscountsPage() {
  const [codes, setCodes] = useState<Discount[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setCodes(await api<Discount[]>("/api/discounts"));
  }
  useEffect(() => {
    load();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api("/api/discounts", {
        method: "POST",
        json: {
          code: editing.code,
          type: editing.type,
          value:
            editing.type === "FIXED"
              ? Math.round(Number(editing.value) * 100)
              : Number(editing.value),
          maxUses: editing.maxUses ? Number(editing.maxUses) : null,
          expiresAt: editing.expiresAt ? new Date(editing.expiresAt).toISOString() : null,
          isActive: true,
        },
      });
      setEditing(null);
      load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function toggle(c: Discount) {
    await api(`/api/discounts/${c.id}`, { method: "PATCH", json: { isActive: !c.isActive } });
    load();
  }
  async function del(id: string) {
    if (!confirm("Delete this code?")) return;
    await api(`/api/discounts/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Discount codes</h1>
        <button
          className="btn-primary"
          onClick={() => setEditing({ code: "", type: "PERCENT", value: 10, maxUses: "", expiresAt: "" })}
        >
          + New code
        </button>
      </div>

      <div className="mt-6 overflow-x-auto card">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Code</th>
              <th className="p-3">Discount</th>
              <th className="p-3">Used</th>
              <th className="p-3">Expires</th>
              <th className="p-3">Status</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {codes.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="p-3 font-mono font-semibold text-slate-800">{c.code}</td>
                <td className="p-3 text-slate-600">
                  {c.type === "PERCENT" ? `${c.value}%` : formatMoney(c.value)}
                </td>
                <td className="p-3 text-slate-600">
                  {c.usedCount}
                  {c.maxUses ? ` / ${c.maxUses}` : ""}
                </td>
                <td className="p-3 text-slate-600">
                  {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : "—"}
                </td>
                <td className="p-3">
                  <button
                    onClick={() => toggle(c)}
                    className={`badge ${c.isActive ? "bg-brand-100 text-brand-700" : "bg-slate-200 text-slate-600"}`}
                  >
                    {c.isActive ? "Active" : "Inactive"}
                  </button>
                </td>
                <td className="p-3 text-right">
                  <button className="text-xs text-red-600 hover:underline" onClick={() => del(c.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {codes.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-400">
                  No discount codes yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <Modal title="New discount code" onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-3">
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Field label="Code">
              <input
                className="input font-mono uppercase"
                value={editing.code}
                onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                required
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type">
                <select
                  className="input"
                  value={editing.type}
                  onChange={(e) => setEditing({ ...editing, type: e.target.value })}
                >
                  <option value="PERCENT">Percent (%)</option>
                  <option value="FIXED">Fixed ($)</option>
                </select>
              </Field>
              <Field label={editing.type === "PERCENT" ? "Percent off" : "Amount off ($)"}>
                <input
                  type="number"
                  step={editing.type === "PERCENT" ? "1" : "0.5"}
                  className="input"
                  value={editing.value}
                  onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Max uses (optional)">
                <input
                  type="number"
                  className="input"
                  value={editing.maxUses}
                  onChange={(e) => setEditing({ ...editing, maxUses: e.target.value })}
                />
              </Field>
              <Field label="Expires (optional)">
                <input
                  type="date"
                  className="input"
                  value={editing.expiresAt}
                  onChange={(e) => setEditing({ ...editing, expiresAt: e.target.value })}
                />
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button className="btn-primary">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
