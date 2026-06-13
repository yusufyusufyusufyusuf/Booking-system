import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // --- Users -------------------------------------------------------------
  const adminPassword = await bcrypt.hash("admin1234", 10);
  const userPassword = await bcrypt.hash("user1234", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@courts.test" },
    update: {},
    create: {
      email: "admin@courts.test",
      name: "Venue Admin",
      phone: "+1 555 0100",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { email: "player@courts.test" },
    update: {},
    create: {
      email: "player@courts.test",
      name: "Sam Player",
      phone: "+1 555 0123",
      passwordHash: userPassword,
      role: "USER",
    },
  });

  console.log(`✔ Admin user: admin@courts.test / admin1234`);
  console.log(`✔ Player user: player@courts.test / user1234`);

  // --- Settings ----------------------------------------------------------
  const settings: Record<string, string> = {
    venueName: "Riverside Courts",
    currency: "usd",
    currencySymbol: "$",
    cancellationHours: "24",
    bookingWindowDays: "30",
    tagline: "Book your court in seconds.",
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }

  // --- Courts ------------------------------------------------------------
  // Wipe + reseed courts/addons/discounts for a clean demo dataset.
  await prisma.court.deleteMany();
  await prisma.addOn.deleteMany();
  await prisma.discountCode.deleteMany();

  const courts = [
    {
      name: "Padel Court 1",
      sport: "Padel",
      description: "Panoramic glass padel court with LED lighting.",
      imageUrl: "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800",
      hourlyPrice: 40,
      capacity: 4,
      sortOrder: 1,
    },
    {
      name: "Padel Court 2",
      sport: "Padel",
      description: "Covered padel court, all-weather play.",
      imageUrl: "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800",
      hourlyPrice: 40,
      capacity: 4,
      sortOrder: 2,
    },
    {
      name: "Tennis Court A",
      sport: "Tennis",
      description: "Professional clay court with seating.",
      imageUrl: "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800",
      hourlyPrice: 30,
      capacity: 4,
      sortOrder: 3,
    },
    {
      name: "Basketball Arena",
      sport: "Basketball",
      description: "Full-size indoor court with scoreboard.",
      imageUrl: "https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800",
      hourlyPrice: 50,
      capacity: 10,
      sortOrder: 4,
    },
  ];

  for (const c of courts) {
    const court = await prisma.court.create({ data: c });
    // Peak pricing: weekday evenings 17:00-22:00 at 1.25x
    await prisma.pricingRule.create({
      data: {
        courtId: court.id,
        label: "Peak evenings",
        dayOfWeek: null,
        startMinute: 17 * 60,
        endMinute: 22 * 60,
        multiplier: 1.25,
      },
    });
  }

  // --- Add-ons -----------------------------------------------------------
  await prisma.addOn.createMany({
    data: [
      { name: "Racket rental", description: "Per racket", priceCents: 500 },
      { name: "Ball basket", description: "Bucket of balls", priceCents: 800 },
      { name: "Coaching (30 min)", description: "Pro coach", priceCents: 2500 },
      { name: "Towel service", description: "Fresh towels", priceCents: 300 },
    ],
  });

  // --- Discount codes ----------------------------------------------------
  await prisma.discountCode.createMany({
    data: [
      { code: "WELCOME10", type: "PERCENT", value: 10, isActive: true },
      { code: "SUMMER5", type: "FIXED", value: 500, isActive: true, maxUses: 100 },
    ],
  });

  console.log("✅ Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
