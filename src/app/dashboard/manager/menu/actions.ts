"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";
import { saveUploadedImage } from "@/lib/upload";

async function auth() { return requireRole(["MANAGER","GERANT","SERVEUR"]); } // serveur can add too per spec

export async function createCategoryAction(formData: FormData) {
  const user = await auth();
  const name = String(formData.get("name") || "").trim();
  if (!name) redirect("/dashboard/manager/menu?error=Nom requis");
  await prisma.category.create({ data: { name, restaurantId: user.restaurantId! } });
  revalidatePath("/dashboard/manager/menu"); redirect("/dashboard/manager/menu?ok=Catégorie ajoutée");
}

export async function createDishAction(formData: FormData) {
  const user = await auth();
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim() || null;
  const price = Math.max(0, parseInt(String(formData.get("price") || "0"), 10) || 0);
  const categoryId = String(formData.get("categoryId") || "") || null;
  const options = String(formData.get("options") || "").trim() || null;
  const defaultImage = String(formData.get("defaultImage") || "").trim();
  const imageUrlRaw = String(formData.get("imageUrl") || "").trim();
  const file = formData.get("imageFile");
  if (!title) redirect("/dashboard/manager/menu?error=Titre requis");

  let imageUrl: string | null = imageUrlRaw || defaultImage || null;
  if (file && file instanceof File && file.size > 0) {
    imageUrl = await saveUploadedImage(file);
  }
  await prisma.dish.create({
    data: { title, description, price, categoryId, options, imageUrl, restaurantId: user.restaurantId! },
  });
  revalidatePath("/dashboard/manager/menu"); redirect("/dashboard/manager/menu?ok=Plat créé");
}

export async function toggleDishAction(id: string, available: boolean) {
  const user = await auth();
  await prisma.dish.updateMany({ where: { id, restaurantId: user.restaurantId! }, data: { available } });
  revalidatePath("/dashboard/manager/menu");
}

export async function deleteDishAction(id: string) {
  const user = await auth();
  await prisma.dish.deleteMany({ where: { id, restaurantId: user.restaurantId! } });
  revalidatePath("/dashboard/manager/menu");
}
