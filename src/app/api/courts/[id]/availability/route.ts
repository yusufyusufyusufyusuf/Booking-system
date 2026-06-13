import { prisma } from "@/lib/prisma";
import { handleError, ok, fail } from "@/lib/api";
import { buildDaySlots } from "@/lib/availability";
import { parseDateKey, toDateKey } from "@/lib/time";

// GET /api/courts/[id]/availability?date=YYYY-MM-DD
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const url = new URL(req.url);
    const dateKey = url.searchParams.get("date") || toDateKey(new Date());
    const day = parseDateKey(dateKey);
    if (Number.isNaN(day.getTime())) return fail("Invalid date", 400);

    const court = await prisma.court.findUnique({
      where: { id: params.id },
      include: { pricingRules: true },
    });
    if (!court) return fail("Court not found", 404);

    const dayStart = new Date(day);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(day);
    dayEnd.setHours(23, 59, 59, 999);

    const [bookings, blocks] = await Promise.all([
      prisma.booking.findMany({
        where: {
          courtId: court.id,
          startTime: { lt: dayEnd },
          endTime: { gt: dayStart },
          status: { not: "CANCELLED" },
        },
        select: { startTime: true, endTime: true, status: true },
      }),
      prisma.block.findMany({
        where: { courtId: court.id, startTime: { lt: dayEnd }, endTime: { gt: dayStart } },
        select: { startTime: true, endTime: true },
      }),
    ]);

    const slots = buildDaySlots(court, day, bookings, blocks);
    return ok({ date: dateKey, courtId: court.id, slotMinutes: court.slotMinutes, slots });
  } catch (err) {
    return handleError(err);
  }
}
