import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.SUPER_ADMIN_EMAIL || "admin@jeresto.local").toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD || "admin123";
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: "SUPER_ADMIN", name: "Super Admin" },
    create: { email, passwordHash, role: "SUPER_ADMIN", name: "Super Admin" },
  });
  console.log("Seeded super admin:", email);
}

main().finally(() => prisma.$disconnect());
