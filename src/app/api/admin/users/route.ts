import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, ok } from "@/lib/api";

export async function GET() {
  try {
    await requireAdmin();
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
        _count: { select: { bookings: true } },
      },
    });
    return ok(users);
  } catch (err) {
    return handleError(err);
  }
}

const schema = z.object({ userId: z.string(), role: z.enum(["USER", "ADMIN"]) });

// PATCH — promote/demote a user.
export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = schema.parse(await req.json());
    const user = await prisma.user.update({
      where: { id: body.userId },
      data: { role: body.role },
      select: { id: true, role: true },
    });
    return ok(user);
  } catch (err) {
    return handleError(err);
  }
}
