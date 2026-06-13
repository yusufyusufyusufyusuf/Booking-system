import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, ok } from "@/lib/api";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const courtId = new URL(req.url).searchParams.get("courtId") || undefined;
    const blocks = await prisma.block.findMany({
      where: courtId ? { courtId } : {},
      orderBy: { startTime: "desc" },
      include: { court: true },
    });
    return ok(blocks);
  } catch (err) {
    return handleError(err);
  }
}

const schema = z.object({
  courtId: z.string(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  reason: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = schema.parse(await req.json());
    const start = new Date(body.startTime);
    const end = new Date(body.endTime);
    if (end <= start) return handleError(new Error("End must be after start"));
    const block = await prisma.block.create({
      data: { courtId: body.courtId, startTime: start, endTime: end, reason: body.reason },
    });
    return ok(block, 201);
  } catch (err) {
    return handleError(err);
  }
}
