import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, ok } from "@/lib/api";

// GET /api/admin/bookings?status=&courtId=&from=&to=
export async function GET(req: Request) {
  try {
    await requireAdmin();
    const sp = new URL(req.url).searchParams;
    const status = sp.get("status") || undefined;
    const courtId = sp.get("courtId") || undefined;

    const bookings = await prisma.booking.findMany({
      where: {
        ...(status ? { status: status as any } : {}),
        ...(courtId ? { courtId } : {}),
      },
      orderBy: { startTime: "desc" },
      take: 200,
      include: {
        court: { select: { name: true, sport: true } },
        user: { select: { name: true, email: true } },
        addOns: { include: { addOn: true } },
      },
    });
    return ok(bookings);
  } catch (err) {
    return handleError(err);
  }
}
