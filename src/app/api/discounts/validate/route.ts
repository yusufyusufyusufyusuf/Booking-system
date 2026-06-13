import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleError, ok } from "@/lib/api";
import { applyDiscount } from "@/lib/pricing";

const schema = z.object({
  code: z.string().min(1),
  subtotalCents: z.number().int().min(0),
});

// POST /api/discounts/validate — preview a discount before checkout.
export async function POST(req: Request) {
  try {
    await requireUser();
    const body = schema.parse(await req.json());
    const code = await prisma.discountCode.findUnique({
      where: { code: body.code.toUpperCase() },
    });
    const result = applyDiscount(code, body.subtotalCents);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}
