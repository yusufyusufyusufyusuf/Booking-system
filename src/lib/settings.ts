import { prisma } from "./prisma";

export interface SiteSettings {
  venueName: string;
  currency: string;
  currencySymbol: string;
  cancellationHours: number;
  bookingWindowDays: number;
  tagline: string;
}

const DEFAULTS: SiteSettings = {
  venueName: "Court Booking",
  currency: "usd",
  currencySymbol: "$",
  cancellationHours: 24,
  bookingWindowDays: 30,
  tagline: "Book your court in seconds.",
};

export async function getSettings(): Promise<SiteSettings> {
  const rows = await prisma.setting.findMany();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    venueName: map.venueName ?? DEFAULTS.venueName,
    currency: map.currency ?? DEFAULTS.currency,
    currencySymbol: map.currencySymbol ?? DEFAULTS.currencySymbol,
    cancellationHours: Number(map.cancellationHours ?? DEFAULTS.cancellationHours),
    bookingWindowDays: Number(map.bookingWindowDays ?? DEFAULTS.bookingWindowDays),
    tagline: map.tagline ?? DEFAULTS.tagline,
  };
}

export async function setSetting(key: string, value: string): Promise<void> {
  await prisma.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}
