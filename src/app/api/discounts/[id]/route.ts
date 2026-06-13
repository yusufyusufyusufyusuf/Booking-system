import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, ok } from "@/lib/api";

const schema = z.object({
  isActive: z.boolean().optional(),
  maxUses: z.number().int().min(1).nullable().optional(),
  value: z.number().int().min(1).optional(),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    const body = schema.parse(await req.json());
    const code = await prisma.discountCode.update({ where: { id: params.id }, data: body });
    return ok(code);
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
    await prisma.discountCode.delete({ where: { id: params.id } });
    return ok({ success: true });
  } catch (err) {
    return handleError(err);
  }
}
