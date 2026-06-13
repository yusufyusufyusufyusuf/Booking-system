import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleError, ok, fail } from "@/lib/api";
import { stripe, isStripeConfigured } from "@/lib/stripe";
import { confirmBooking } from "@/lib/booking";

const schema = z.object({ bookingId: z.string() });

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

// POST /api/checkout — start payment for a pending booking.
export async function POST(req: Request) {
  try {
    const session = await requireUser();
    const { bookingId } = schema.parse(await req.json());

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { court: true, addOns: { include: { addOn: true } } },
    });
    if (!booking) return fail("Booking not found", 404);
    if (booking.userId !== session.userId) return fail("Forbidden", 403);
    if (booking.paymentStatus === "PAID") {
      return ok({ url: `${appUrl}/bookings/${booking.id}?paid=1` });
    }

    // ---- MOCK MODE: no Stripe keys → confirm instantly --------------------
    if (!isStripeConfigured || !stripe) {
      await confirmBooking(booking.id, booking.discountCodeId);
      return ok({
        url: `${appUrl}/bookings/${booking.id}?paid=1&mock=1`,
        mock: true,
      });
    }

    // ---- REAL STRIPE: create a Checkout Session ---------------------------
    // Ensure a Stripe customer so the card can be saved for future bookings.
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    let customerId = user?.stripeCustomerId || undefined;
    if (!customerId && user) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      await prisma.user.update({ where: { id: user.id }, data: { stripeCustomerId: customerId } });
    }

    const checkout = await stripe.checkout.sessions.create({
      mode: "payment",
      customer: customerId,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: booking.currency,
            unit_amount: booking.totalCents,
            product_data: {
              name: `${booking.court.name} — ${booking.court.sport}`,
              description: `${booking.startTime.toLocaleString()} (${
                booking.addOns.length
              } add-ons)`,
            },
          },
        },
      ],
      // Save the card for future use.
      payment_intent_data: { setup_future_usage: "on_session" },
      success_url: `${appUrl}/bookings/${booking.id}?paid=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/bookings/${booking.id}?cancelled=1`,
      metadata: { bookingId: booking.id },
    });

    await prisma.booking.update({
      where: { id: booking.id },
      data: { stripeSessionId: checkout.id },
    });

    return ok({ url: checkout.url });
  } catch (err) {
    return handleError(err);
  }
}
