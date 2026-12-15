"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";

export async function createTableAction(formData: FormData) {
  const user = await requireRole(["MANAGER","GERANT"]);
  const name = String(formData.get("name") || "").trim();
  if (!name) redirect("/dashboard/manager/tables?error=Nom requis");
  await prisma.table.create({ data: { name, restaurantId: user.restaurantId! } });
  revalidatePath("/dashboard/manager/tables");
  redirect("/dashboard/manager/tables?ok=Table créée");
}

export async function deleteTableAction(id: string) {
  const user = await requireRole(["MANAGER","GERANT"]);
  await prisma.table.deleteMany({ where: { id, restaurantId: user.restaurantId! } });
  revalidatePath("/dashboard/manager/tables");
}
