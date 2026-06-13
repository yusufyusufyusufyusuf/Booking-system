import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, ok } from "@/lib/api";

export async function GET() {
  try {
    await requireAdmin();
    const codes = await prisma.discountCode.findMany({ orderBy: { createdAt: "desc" } });
    return ok(codes);
  } catch (err) {
    return handleError(err);
  }
}

const schema = z.object({
  code: z.string().min(2).transform((s) => s.toUpperCase()),
  type: z.enum(["PERCENT", "FIXED"]),
  value: z.number().int().min(1),
  maxUses: z.number().int().min(1).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = schema.parse(await req.json());
    const code = await prisma.discountCode.create({
      data: {
        code: body.code,
        type: body.type,
        value: body.value,
        maxUses: body.maxUses ?? null,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        isActive: body.isActive ?? true,
      },
    });
    return ok(code, 201);
  } catch (err) {
    return handleError(err);
  }
}
