import type { Court, PricingRule, DiscountCode } from "@prisma/client";
import { minuteOfDay } from "./time";

/**
 * Compute the price (in cents) for a single slot on a court, applying any
 * matching pricing rule (peak/off-peak). The highest matching multiplier wins.
 */
export function slotPriceCents(
  court: Pick<Court, "hourlyPrice" | "slotMinutes">,
  rules: PricingRule[],
  start: Date
): number {
  const base = (court.hourlyPrice * 100 * court.slotMinutes) / 60;
  const dow = start.getDay();
  const minute = minuteOfDay(start);

  let multiplier = 1;
  for (const rule of rules) {
    if (rule.dayOfWeek !== null && rule.dayOfWeek !== dow) continue;
    if (minute >= rule.startMinute && minute < rule.endMinute) {
      multiplier = Math.max(multiplier, rule.multiplier);
    }
  }
  return Math.round(base * multiplier);
}

/** Price a contiguous range of slots. */
export function rangePriceCents(
  court: Pick<Court, "hourlyPrice" | "slotMinutes">,
  rules: PricingRule[],
  start: Date,
  slots: number
): number {
  let total = 0;
  for (let i = 0; i < slots; i++) {
    const slotStart = new Date(start.getTime() + i * court.slotMinutes * 60_000);
    total += slotPriceCents(court, rules, slotStart);
  }
  return total;
}

export interface DiscountResult {
  valid: boolean;
  discountCents: number;
  reason?: string;
}

/** Validate a discount code against a subtotal and return the discount amount. */
export function applyDiscount(
  code: DiscountCode | null,
  subtotalCents: number
): DiscountResult {
  if (!code) return { valid: false, discountCents: 0, reason: "Code not found" };
  if (!code.isActive) return { valid: false, discountCents: 0, reason: "Code is inactive" };
  if (code.expiresAt && code.expiresAt < new Date())
    return { valid: false, discountCents: 0, reason: "Code has expired" };
  if (code.maxUses !== null && code.usedCount >= code.maxUses)
    return { valid: false, discountCents: 0, reason: "Code usage limit reached" };

  const discount =
    code.type === "PERCENT"
      ? Math.round((subtotalCents * code.value) / 100)
      : Math.min(code.value, subtotalCents);

  return { valid: true, discountCents: discount };
}
