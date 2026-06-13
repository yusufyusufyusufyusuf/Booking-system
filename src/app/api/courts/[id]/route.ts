import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, ok, fail } from "@/lib/api";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const court = await prisma.court.findUnique({
    where: { id: params.id },
    include: { pricingRules: true },
  });
  if (!court) return fail("Court not found", 404);
  return ok(court);
}

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  sport: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  imageUrl: z.string().url().nullable().optional().or(z.literal("")),
  hourlyPrice: z.number().positive().optional(),
  openMinute: z.number().int().min(0).max(1440).optional(),
  closeMinute: z.number().int().min(0).max(1440).optional(),
  slotMinutes: z.number().int().min(15).max(240).optional(),
  capacity: z.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    const body = updateSchema.parse(await req.json());
    const data = { ...body };
    if (data.imageUrl === "") data.imageUrl = null;
    const court = await prisma.court.update({ where: { id: params.id }, data });
    return ok(court);
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    await prisma.court.delete({ where: { id: params.id } });
    return ok({ success: true });
  } catch (err) {
    return handleError(err);
  }
}
