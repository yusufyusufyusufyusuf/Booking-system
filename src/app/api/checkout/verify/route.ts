import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleError, ok, fail } from "@/lib/api";
import { stripe } from "@/lib/stripe";
import { confirmBooking } from "@/lib/booking";

// POST /api/checkout/verify — used by the confirmation page to reconcile a
// booking when returning from Stripe, in case the webhook hasn't arrived yet
// (common in local development).
export async function POST(req: Request) {
  try {
    const session = await requireUser();
    const { bookingId } = await req.json();

    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) return fail("Booking not found", 404);
    if (booking.userId !== session.userId) return fail("Forbidden", 403);
    if (booking.paymentStatus === "PAID") return ok({ paid: true });

    if (stripe && booking.stripeSessionId) {
      const cs = await stripe.checkout.sessions.retrieve(booking.stripeSessionId);
      if (cs.payment_status === "paid") {
        await prisma.booking.update({
          where: { id: booking.id },
          data: { stripePaymentIntentId: cs.payment_intent as string },
        });
        await confirmBooking(booking.id, booking.discountCodeId);
        return ok({ paid: true });
      }
    }

    return ok({ paid: false });
  } catch (err) {
    return handleError(err);
  }
}
