import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleError, ok, fail } from "@/lib/api";
import { stripe } from "@/lib/stripe";
import { getSettings } from "@/lib/settings";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requireUser();
    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
      include: { court: true, addOns: { include: { addOn: true } }, review: true },
    });
    if (!booking) return fail("Booking not found", 404);
    if (booking.userId !== session.userId && session.role !== "ADMIN") {
      return fail("Forbidden", 403);
    }
    return ok(booking);
  } catch (err) {
    return handleError(err);
  }
}

// PATCH — cancel a booking (with refund if it was paid + Stripe configured)
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requireUser();
    const body = await req.json().catch(() => ({}));
    const action = body.action as string | undefined;

    const booking = await prisma.booking.findUnique({ where: { id: params.id } });
    if (!booking) return fail("Booking not found", 404);
    const isOwner = booking.userId === session.userId;
    const isAdmin = session.role === "ADMIN";
    if (!isOwner && !isAdmin) return fail("Forbidden", 403);

    if (action !== "cancel") return fail("Unknown action", 400);
    if (booking.status === "CANCELLED") return fail("Already cancelled", 400);

    // Enforce the cancellation window for non-admins.
    if (!isAdmin) {
      const settings = await getSettings();
      const cutoff = new Date(
        booking.startTime.getTime() - settings.cancellationHours * 60 * 60 * 1000
      );
      if (new Date() > cutoff) {
        return fail(
          `Bookings can only be cancelled at least ${settings.cancellationHours}h in advance.`,
          400
        );
      }
    }

    // Issue a Stripe refund if applicable.
    let paymentStatus = booking.paymentStatus;
    if (booking.paymentStatus === "PAID" && booking.stripePaymentIntentId && stripe) {
      try {
        await stripe.refunds.create({ payment_intent: booking.stripePaymentIntentId });
        paymentStatus = "REFUNDED";
      } catch (e) {
        console.error("Refund failed", e);
      }
    } else if (booking.paymentStatus === "PAID") {
      paymentStatus = "REFUNDED"; // mock mode
    }

    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: { status: "CANCELLED", paymentStatus },
    });
    return ok(updated);
  } catch (err) {
    return handleError(err);
  }
}
