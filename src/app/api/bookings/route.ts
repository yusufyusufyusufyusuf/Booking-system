import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleError, ok, fail } from "@/lib/api";
import { rangePriceCents, applyDiscount } from "@/lib/pricing";
import { overlaps, minuteOfDay } from "@/lib/time";

const schema = z.object({
  courtId: z.string(),
  start: z.string().datetime(),
  slots: z.number().int().min(1).max(12),
  addOns: z
    .array(z.object({ addOnId: z.string(), quantity: z.number().int().min(1).max(20) }))
    .optional()
    .default([]),
  discountCode: z.string().optional(),
  notes: z.string().max(500).optional(),
});

// GET — current user's bookings
export async function GET() {
  try {
    const session = await requireUser();
    const bookings = await prisma.booking.findMany({
      where: { userId: session.userId },
      orderBy: { startTime: "desc" },
      include: {
        court: true,
        addOns: { include: { addOn: true } },
        review: true,
      },
    });
    return ok(bookings);
  } catch (err) {
    return handleError(err);
  }
}

// POST — create a pending booking
export async function POST(req: Request) {
  try {
    const session = await requireUser();
    const body = schema.parse(await req.json());

    const court = await prisma.court.findUnique({
      where: { id: body.courtId },
      include: { pricingRules: true },
    });
    if (!court || !court.isActive) return fail("Court not available", 404);

    const start = new Date(body.start);
    const end = new Date(start.getTime() + body.slots * court.slotMinutes * 60_000);

    if (start < new Date()) return fail("Cannot book a time in the past", 400);

    // Validate within operating hours.
    const startMin = minuteOfDay(start);
    const endMin = startMin + body.slots * court.slotMinutes;
    if (startMin < court.openMinute || endMin > court.closeMinute) {
      return fail("Selected time is outside operating hours", 400);
    }

    // Resolve add-ons & price snapshot.
    const addOnRows = body.addOns.length
      ? await prisma.addOn.findMany({
          where: { id: { in: body.addOns.map((a) => a.addOnId) }, isActive: true },
        })
      : [];
    const addOnLines = body.addOns
      .map((a) => {
        const found = addOnRows.find((r) => r.id === a.addOnId);
        if (!found) return null;
        return { addOnId: a.addOnId, quantity: a.quantity, priceCents: found.priceCents };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    const addOnsCents = addOnLines.reduce((sum, l) => sum + l.priceCents * l.quantity, 0);

    // Resolve discount.
    let discountCodeId: string | null = null;
    let discountCents = 0;
    const subtotalCents = rangePriceCents(court, court.pricingRules, start, body.slots);

    if (body.discountCode) {
      const code = await prisma.discountCode.findUnique({
        where: { code: body.discountCode.toUpperCase() },
      });
      const result = applyDiscount(code, subtotalCents);
      if (!result.valid) return fail(result.reason || "Invalid discount code", 400);
      discountCodeId = code!.id;
      discountCents = result.discountCents;
    }

    const totalCents = Math.max(0, subtotalCents - discountCents) + addOnsCents;

    // Create booking inside a transaction, re-checking for overlap to guard
    // against two people booking the same slot simultaneously.
    const booking = await prisma.$transaction(async (tx) => {
      const clashes = await tx.booking.findMany({
        where: {
          courtId: court.id,
          status: { not: "CANCELLED" },
          startTime: { lt: end },
          endTime: { gt: start },
        },
        select: { startTime: true, endTime: true },
      });
      if (clashes.some((c) => overlaps(start, end, c.startTime, c.endTime))) {
        throw new BookingClash();
      }

      const blocks = await tx.block.findMany({
        where: { courtId: court.id, startTime: { lt: end }, endTime: { gt: start } },
        select: { startTime: true, endTime: true },
      });
      if (blocks.some((b) => overlaps(start, end, b.startTime, b.endTime))) {
        throw new BookingClash();
      }

      return tx.booking.create({
        data: {
          userId: session.userId,
          courtId: court.id,
          startTime: start,
          endTime: end,
          status: "PENDING",
          paymentStatus: "UNPAID",
          subtotalCents,
          discountCents,
          addOnsCents,
          totalCents,
          currency: court ? "usd" : "usd",
          discountCodeId,
          notes: body.notes,
          addOns: { create: addOnLines },
        },
      });
    });

    return ok({ id: booking.id, totalCents: booking.totalCents }, 201);
  } catch (err) {
    if (err instanceof BookingClash) {
      return fail("That time slot was just taken. Please pick another.", 409);
    }
    return handleError(err);
  }
}

class BookingClash extends Error {}
