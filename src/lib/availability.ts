import type { Court, PricingRule, Booking, Block } from "@prisma/client";
import { dateAtMinute, overlaps } from "./time";
import { slotPriceCents } from "./pricing";

export interface Slot {
  startMinute: number;
  start: string; // ISO
  end: string; // ISO
  available: boolean;
  reason?: "booked" | "blocked" | "past";
  priceCents: number;
}

/**
 * Build the list of bookable slots for a court on a given day, marking each
 * slot's availability against existing bookings and admin blocks.
 */
export function buildDaySlots(
  court: Court & { pricingRules: PricingRule[] },
  day: Date,
  bookings: Pick<Booking, "startTime" | "endTime" | "status">[],
  blocks: Pick<Block, "startTime" | "endTime">[]
): Slot[] {
  const slots: Slot[] = [];
  const now = new Date();

  for (let m = court.openMinute; m + court.slotMinutes <= court.closeMinute; m += court.slotMinutes) {
    const start = dateAtMinute(day, m);
    const end = dateAtMinute(day, m + court.slotMinutes);

    const isBooked = bookings.some(
      (b) => b.status !== "CANCELLED" && overlaps(start, end, b.startTime, b.endTime)
    );
    const isBlocked = blocks.some((b) => overlaps(start, end, b.startTime, b.endTime));
    const isPast = end <= now;

    let available = true;
    let reason: Slot["reason"];
    if (isPast) {
      available = false;
      reason = "past";
    } else if (isBlocked) {
      available = false;
      reason = "blocked";
    } else if (isBooked) {
      available = false;
      reason = "booked";
    }

    slots.push({
      startMinute: m,
      start: start.toISOString(),
      end: end.toISOString(),
      available,
      reason,
      priceCents: slotPriceCents(court, court.pricingRules, start),
    });
  }

  return slots;
}
