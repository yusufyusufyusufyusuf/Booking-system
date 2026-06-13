"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/fetcher";
import { Field } from "@/components/admin/ui";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, string> | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<Record<string, string>>("/api/settings").then((s) =>
      setSettings(Object.fromEntries(Object.entries(s).map(([k, v]) => [k, String(v)])))
    );
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    await api("/api/settings", { method: "PATCH", json: settings });
    setSaving(false);
    setSaved(true);
  }

  if (!settings) return <p className="text-slate-500">Loading…</p>;

  const set = (k: string, v: string) => setSettings({ ...settings, [k]: v });

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
      <p className="mt-1 text-sm text-slate-500">Customize your venue and booking policies.</p>

      <form onSubmit={save} className="card mt-6 space-y-4 p-6">
        <Field label="Venue name">
          <input className="input" value={settings.venueName} onChange={(e) => set("venueName", e.target.value)} />
        </Field>
        <Field label="Tagline">
          <input className="input" value={settings.tagline} onChange={(e) => set("tagline", e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Currency (ISO)">
            <input className="input" value={settings.currency} onChange={(e) => set("currency", e.target.value)} />
          </Field>
          <Field label="Currency symbol">
            <input className="input" value={settings.currencySymbol} onChange={(e) => set("currencySymbol", e.target.value)} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Cancellation window (hours)">
            <input
              type="number"
              className="input"
              value={settings.cancellationHours}
              onChange={(e) => set("cancellationHours", e.target.value)}
            />
          </Field>
          <Field label="Booking window (days ahead)">
            <input
              type="number"
              className="input"
              value={settings.bookingWindowDays}
              onChange={(e) => set("bookingWindowDays", e.target.value)}
            />
          </Field>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button className="btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Save settings"}
          </button>
          {saved && <span className="text-sm text-brand-600">Saved ✓</span>}
        </div>
      </form>
    </div>
  );
}
