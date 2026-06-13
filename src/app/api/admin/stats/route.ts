import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, ok } from "@/lib/api";

export async function GET() {
  try {
    await requireAdmin();
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const last30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [totalBookings, upcoming, paidAgg, courts, users, recent, perDay] =
      await Promise.all([
        prisma.booking.count(),
        prisma.booking.count({
          where: { startTime: { gte: now }, status: { not: "CANCELLED" } },
        }),
        prisma.booking.aggregate({
          _sum: { totalCents: true },
          where: { paymentStatus: "PAID" },
        }),
        prisma.court.count(),
        prisma.user.count(),
        prisma.booking.findMany({
          orderBy: { createdAt: "desc" },
          take: 8,
          include: {
            court: { select: { name: true } },
            user: { select: { name: true } },
          },
        }),
        prisma.booking.findMany({
          where: { createdAt: { gte: last30 }, paymentStatus: "PAID" },
          select: { createdAt: true, totalCents: true },
        }),
      ]);

    // Build a 30-day revenue series.
    const byDay = new Map<string, number>();
    for (const b of perDay) {
      const key = b.createdAt.toISOString().slice(0, 10);
      byDay.set(key, (byDay.get(key) || 0) + b.totalCents);
    }
    const series: { date: string; cents: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      series.push({ date: key, cents: byDay.get(key) || 0 });
    }

    return ok({
      totalBookings,
      upcoming,
      revenueCents: paidAgg._sum.totalCents || 0,
      courts,
      users,
      recent,
      series,
    });
  } catch (err) {
    return handleError(err);
  }
}
