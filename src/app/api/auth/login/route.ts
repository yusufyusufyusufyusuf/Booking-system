import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createSession } from "@/lib/auth";
import { handleError, ok, fail } from "@/lib/api";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = schema.parse(await req.json());
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      return fail("Invalid email or password", 401);
    }

    await createSession({
      userId: user.id,
      email: user.email,
      role: user.role as "USER" | "ADMIN",
      name: user.name,
    });

    return ok({ id: user.id, email: user.email, name: user.name, role: user.role });
  } catch (err) {
    return handleError(err);
  }
}
