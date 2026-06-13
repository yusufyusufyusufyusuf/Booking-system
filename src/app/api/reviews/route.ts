import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleError, ok, fail } from "@/lib/api";

const schema = z.object({
  bookingId: z.string(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

// POST /api/reviews — leave a review for a completed booking.
export async function POST(req: Request) {
  try {
    const session = await requireUser();
    const body = schema.parse(await req.json());

    const booking = await prisma.booking.findUnique({ where: { id: body.bookingId } });
    if (!booking) return fail("Booking not found", 404);
    if (booking.userId !== session.userId) return fail("Forbidden", 403);
    if (booking.endTime > new Date()) return fail("You can only review past bookings", 400);

    const review = await prisma.review.upsert({
      where: { bookingId: booking.id },
      update: { rating: body.rating, comment: body.comment },
      create: {
        bookingId: booking.id,
        userId: session.userId,
        courtId: booking.courtId,
        rating: body.rating,
        comment: body.comment,
      },
    });
    return ok(review, 201);
  } catch (err) {
    return handleError(err);
  }
}
