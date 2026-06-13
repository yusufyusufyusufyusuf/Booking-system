import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, createSession } from "@/lib/auth";
import { handleError, ok, fail } from "@/lib/api";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8),
});

export async function POST(req: Request) {
  try {
    const body = schema.parse(await req.json());
    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) return fail("An account with this email already exists", 409);

    const user = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        phone: body.phone,
        passwordHash: await hashPassword(body.password),
      },
    });

    await createSession({
      userId: user.id,
      email: user.email,
      role: user.role as "USER" | "ADMIN",
      name: user.name,
    });

    return ok({ id: user.id, email: user.email, name: user.name, role: user.role }, 201);
  } catch (err) {
    return handleError(err);
  }
}
