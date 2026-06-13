import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, requireAdmin } from "@/lib/auth";
import { handleError, ok } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  const isAdmin = session?.role === "ADMIN";

  const courts = await prisma.court.findMany({
    where: isAdmin ? {} : { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      pricingRules: true,
      reviews: { select: { rating: true } },
    },
  });

  const withRatings = courts.map((c) => {
    const ratings = c.reviews.map((r) => r.rating);
    const avg = ratings.length
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : null;
    const { reviews, ...rest } = c;
    return { ...rest, avgRating: avg, reviewCount: ratings.length };
  });

  return ok(withRatings);
}

const createSchema = z.object({
  name: z.string().min(1),
  sport: z.string().min(1),
  description: z.string().optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
  hourlyPrice: z.number().positive(),
  openMinute: z.number().int().min(0).max(1440).optional(),
  closeMinute: z.number().int().min(0).max(1440).optional(),
  slotMinutes: z.number().int().min(15).max(240).optional(),
  capacity: z.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = createSchema.parse(await req.json());
    const court = await prisma.court.create({
      data: { ...body, imageUrl: body.imageUrl || null },
    });
    return ok(court, 201);
  } catch (err) {
    return handleError(err);
  }
}
