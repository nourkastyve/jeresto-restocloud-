"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { requireRole } from "@/lib/guards";

export async function createStaffAction(formData: FormData) {
  const user = await requireRole(["GERANT"]);
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const role = String(formData.get("role") || "");
  if (!name || !email || password.length < 6 || !["MANAGER","SERVEUR","CUISINIER"].includes(role)) {
    redirect("/dashboard/gerant?error=" + encodeURIComponent("Champs invalides."));
  }
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) redirect("/dashboard/gerant?error=" + encodeURIComponent("Email déjà utilisé."));
  await prisma.user.create({ data: { name, email, passwordHash: await hashPassword(password), role, restaurantId: user.restaurantId } });
  revalidatePath("/dashboard/gerant");
  redirect("/dashboard/gerant?ok=" + encodeURIComponent("Compte créé."));
}
