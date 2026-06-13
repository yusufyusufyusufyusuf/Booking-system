import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, ok } from "@/lib/api";

const schema = z.object({
  label: z.string().min(1),
  dayOfWeek: z.number().int().min(0).max(6).nullable().optional(),
  startMinute: z.number().int().min(0).max(1440),
  endMinute: z.number().int().min(0).max(1440),
  multiplier: z.number().min(0.1).max(10),
});

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    const body = schema.parse(await req.json());
    const rule = await prisma.pricingRule.create({
      data: {
        courtId: params.id,
        label: body.label,
        dayOfWeek: body.dayOfWeek ?? null,
        startMinute: body.startMinute,
        endMinute: body.endMinute,
        multiplier: body.multiplier,
      },
    });
    return ok(rule, 201);
  } catch (err) {
    return handleError(err);
  }
}
