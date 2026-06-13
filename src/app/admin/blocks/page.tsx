"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/fetcher";

interface Court {
  id: string;
  name: string;
}
interface Block {
  id: string;
  startTime: string;
  endTime: string;
  reason: string;
  court: { name: string };
}

export default function AdminBlocksPage() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [form, setForm] = useState({ courtId: "", date: "", start: "18:00", end: "20:00", reason: "" });
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [c, b] = await Promise.all([api<Court[]>("/api/courts"), api<Block[]>("/api/blocks")]);
    setCourts(c);
    setBlocks(b);
    if (!form.courtId && c.length) setForm((f) => ({ ...f, courtId: c[0].id }));
  }
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const startTime = new Date(`${form.date}T${form.start}`).toISOString();
      const endTime = new Date(`${form.date}T${form.end}`).toISOString();
      await api("/api/blocks", {
        method: "POST",
        json: { courtId: form.courtId, startTime, endTime, reason: form.reason },
      });
      setForm({ ...form, reason: "" });
      load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function del(id: string) {
    await api(`/api/blocks/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Court blocks</h1>
      <p className="mt-1 text-sm text-slate-500">
        Close a court for maintenance, tournaments, or private events. Blocked times can&apos;t be
        booked.
      </p>

      <form onSubmit={add} className="card mt-6 grid gap-3 p-4 sm:grid-cols-6">
        <select
          className="input sm:col-span-2"
          value={form.courtId}
          onChange={(e) => setForm({ ...form, courtId: e.target.value })}
          required
        >
          {courts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          className="input"
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          required
        />
        <input
          type="time"
          className="input"
          value={form.start}
          onChange={(e) => setForm({ ...form, start: e.target.value })}
          required
        />
        <input
          type="time"
          className="input"
          value={form.end}
          onChange={(e) => setForm({ ...form, end: e.target.value })}
          required
        />
        <input
          className="input sm:col-span-5"
          placeholder="Reason (e.g. Resurfacing)"
          value={form.reason}
          onChange={(e) => setForm({ ...form, reason: e.target.value })}
          required
        />
        <button className="btn-primary">Add block</button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <div className="mt-6 space-y-2">
        {blocks.length === 0 && <p className="text-sm text-slate-500">No active blocks.</p>}
        {blocks.map((b) => (
          <div key={b.id} className="card flex items-center justify-between p-4 text-sm">
            <div>
              <span className="font-medium text-slate-800">{b.court.name}</span>
              <span className="text-slate-400"> · {b.reason}</span>
              <div className="text-xs text-slate-500">
                {new Date(b.startTime).toLocaleString()} → {new Date(b.endTime).toLocaleString()}
              </div>
            </div>
            <button className="text-red-600 hover:underline" onClick={() => del(b.id)}>
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
