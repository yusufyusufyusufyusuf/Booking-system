import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, getSession } from "@/lib/auth";
import { handleError, ok } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  const isAdmin = session?.role === "ADMIN";
  const addOns = await prisma.addOn.findMany({
    where: isAdmin ? {} : { isActive: true },
    orderBy: { name: "asc" },
  });
  return ok(addOns);
}

const schema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  priceCents: z.number().int().min(0),
  isActive: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = schema.parse(await req.json());
    const addOn = await prisma.addOn.create({ data: body });
    return ok(addOn, 201);
  } catch (err) {
    return handleError(err);
  }
}
