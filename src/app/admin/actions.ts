"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { requireRole } from "@/lib/guards";
import { slugify } from "@/lib/utils";

export async function createRestaurantAction(formData: FormData) {
  await requireRole(["SUPER_ADMIN"]);
  const name = String(formData.get("name") || "").trim();
  const address = String(formData.get("address") || "").trim() || null;
  const phone = String(formData.get("phone") || "").trim() || null;
  const managerName = String(formData.get("managerName") || "").trim();
  const managerEmail = String(formData.get("managerEmail") || "").trim().toLowerCase();
  const managerPassword = String(formData.get("managerPassword") || "");
  if (!name || !managerName || !managerEmail || managerPassword.length < 6) {
    redirect("/admin?error=" + encodeURIComponent("Champs invalides."));
  }

  const base = slugify(name) || "restaurant";
  let slug = base;
  for (let i = 1; i < 100; i++) {
    const exists = await prisma.restaurant.findUnique({ where: { slug } });
    if (!exists) break;
    slug = `${base}-${i}`;
  }

  const existing = await prisma.user.findUnique({ where: { email: managerEmail } });
  if (existing) redirect("/admin?error=" + encodeURIComponent("Cet email est déjà utilisé."));

  const passwordHash = await hashPassword(managerPassword);
  await prisma.restaurant.create({
    data: {
      name, slug, address, phone,
      users: {
        create: { name: managerName, email: managerEmail, passwordHash, role: "GERANT" },
      },
    },
  });

  revalidatePath("/admin");
  redirect("/admin?ok=" + encodeURIComponent("Restaurant et gérant créés."));
}
