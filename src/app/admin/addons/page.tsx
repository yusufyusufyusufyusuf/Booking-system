"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/fetcher";
import { formatMoney } from "@/lib/money";
import { Modal, Field } from "@/components/admin/ui";

interface AddOn {
  id: string;
  name: string;
  description?: string | null;
  priceCents: number;
  isActive: boolean;
}

export default function AdminAddonsPage() {
  const [addons, setAddons] = useState<AddOn[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setAddons(await api<AddOn[]>("/api/addons"));
  }
  useEffect(() => {
    load();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        name: editing.name,
        description: editing.description,
        priceCents: Math.round(Number(editing.priceDollars) * 100),
        isActive: editing.isActive,
      };
      if (editing.id) await api(`/api/addons/${editing.id}`, { method: "PATCH", json: payload });
      else await api("/api/addons", { method: "POST", json: payload });
      setEditing(null);
      load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function del(id: string) {
    if (!confirm("Delete this add-on?")) return;
    await api(`/api/addons/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Add-ons</h1>
        <button
          className="btn-primary"
          onClick={() =>
            setEditing({ name: "", description: "", priceDollars: 5, isActive: true })
          }
        >
          + New add-on
        </button>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Extras customers can add to a booking — racket rental, coaching, towels, etc.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {addons.map((a) => (
          <div key={a.id} className="card flex items-center justify-between p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-800">{a.name}</span>
                {!a.isActive && <span className="badge bg-red-100 text-red-700">Off</span>}
              </div>
              {a.description && <p className="text-xs text-slate-500">{a.description}</p>}
              <p className="mt-1 text-sm font-medium text-brand-700">{formatMoney(a.priceCents)}</p>
            </div>
            <div className="flex gap-2">
              <button
                className="btn-secondary"
                onClick={() =>
                  setEditing({ ...a, priceDollars: (a.priceCents / 100).toString() })
                }
              >
                Edit
              </button>
              <button className="btn-danger" onClick={() => del(a.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <Modal title={editing.id ? "Edit add-on" : "New add-on"} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-3">
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Field label="Name">
              <input
                className="input"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                required
              />
            </Field>
            <Field label="Description">
              <input
                className="input"
                value={editing.description || ""}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
            </Field>
            <Field label="Price ($)">
              <input
                type="number"
                step="0.5"
                className="input"
                value={editing.priceDollars}
                onChange={(e) => setEditing({ ...editing, priceDollars: e.target.value })}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              Active
            </label>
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
