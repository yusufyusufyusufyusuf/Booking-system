import { prisma } from "@/lib/prisma";
import { stripe, isStripeConfigured } from "@/lib/stripe";
import { confirmBooking } from "@/lib/booking";
import type Stripe from "stripe";

// Stripe requires the raw body to verify the signature.
export async function POST(req: Request) {
  if (!isStripeConfigured || !stripe) {
    return new Response("Stripe not configured", { status: 400 });
  }

  const sig = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const raw = await req.text();

  let event: Stripe.Event;
  try {
    if (!sig || !secret) throw new Error("Missing signature or webhook secret");
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch (err) {
    console.error("Webhook signature verification failed", err);
    return new Response("Invalid signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const bookingId = session.metadata?.bookingId;
      if (bookingId) {
        const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
        if (booking) {
          await prisma.booking.update({
            where: { id: bookingId },
            data: { stripePaymentIntentId: session.payment_intent as string },
          });
          await confirmBooking(bookingId, booking.discountCodeId);
        }
      }
      break;
    }
    case "charge.refunded": {
      const charge = event.data.object as Stripe.Charge;
      const pi = charge.payment_intent as string;
      if (pi) {
        await prisma.booking.updateMany({
          where: { stripePaymentIntentId: pi },
          data: { paymentStatus: "REFUNDED" },
        });
      }
      break;
    }
  }

  return new Response("ok", { status: 200 });
}
