import { prisma } from "./prisma";

/** Mark a booking paid + confirmed and burn the discount code. Idempotent. */
export async function confirmBooking(bookingId: string, discountCodeId: string | null) {
  await prisma.$transaction(async (tx) => {
    const b = await tx.booking.findUnique({ where: { id: bookingId } });
    if (!b || b.paymentStatus === "PAID") return;
    await tx.booking.update({
      where: { id: bookingId },
      data: { paymentStatus: "PAID", status: "CONFIRMED" },
    });
    if (discountCodeId) {
      await tx.discountCode.update({
        where: { id: discountCodeId },
        data: { usedCount: { increment: 1 } },
      });
    }
  });
}
