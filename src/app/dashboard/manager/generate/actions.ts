"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";

const target = "/dashboard/manager/generate";

async function auth() {
  return requireRole(["MANAGER", "GERANT"]);
}

function done(message: string) {
  redirect(`${target}?ok=${encodeURIComponent(message)}`);
}

function fail(message: string) {
  redirect(`${target}?error=${encodeURIComponent(message)}`);
}

export async function generateTablesAction(formData: FormData) {
  const user = await auth();
  const restaurantId = user.restaurantId!;
  const prefix = String(formData.get("prefix") || "").trim() || "Table";
  const count = Math.min(50, Math.max(1, parseInt(String(formData.get("count") || "1"), 10) || 1));
  const start = Math.max(1, parseInt(String(formData.get("start") || "1"), 10) || 1);

  const existing = await prisma.table.findMany({ where: { restaurantId }, select: { name: true } });
  const names = new Set(existing.map((table) => table.name));
  const rows: { name: string; restaurantId: string }[] = [];
  let number = start;
  while (rows.length < count) {
    const name = `${prefix} ${number++}`;
    if (names.has(name)) continue;
    names.add(name);
    rows.push({ name, restaurantId });
  }

  await prisma.table.createMany({ data: rows });
  revalidatePath("/dashboard/manager/tables");
  done(`${rows.length} table(s) générée(s) avec leur QR code`);
}

export async function generateCategoriesAction(formData: FormData) {
  const user = await auth();
  const restaurantId = user.restaurantId!;
  const names = String(formData.get("names") || "")
    .split(/[\n,]/)
    .map((name) => name.trim())
    .filter(Boolean);
  if (names.length === 0) fail("Indiquez au moins une catégorie");

  const existing = await prisma.category.findMany({ where: { restaurantId }, select: { name: true } });
  const known = new Set(existing.map((category) => category.name));
  const rows = names.filter((name) => !known.has(name)).map((name) => ({ name, restaurantId }));
  if (rows.length === 0) fail("Ces catégories existent déjà");

  await prisma.category.createMany({ data: rows });
  revalidatePath("/dashboard/manager/menu");
  done(`${rows.length} catégorie(s) générée(s)`);
}

export async function generateDishesAction(formData: FormData) {
  const user = await auth();
  const restaurantId = user.restaurantId!;
  const categoryId = String(formData.get("categoryId") || "") || null;
  const imageUrl = String(formData.get("imageUrl") || "") || null;
  const lines = String(formData.get("items") || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const rows = lines.flatMap((line) => {
    const [titleRaw, priceRaw, ...descriptionParts] = line.split("|");
    const title = (titleRaw || "").trim();
    if (!title) return [];
    const price = parseInt((priceRaw || "0").trim(), 10);
    return [{
      title,
      price: Number.isFinite(price) && price > 0 ? price : 0,
      description: descriptionParts.join("|").trim() || null,
      categoryId,
      imageUrl,
      restaurantId,
    }];
  });
  if (rows.length === 0) fail("Aucun plat valide : utilisez « Titre | Prix | Description »");

  if (categoryId) {
    const category = await prisma.category.findFirst({ where: { id: categoryId, restaurantId } });
    if (!category) fail("Catégorie invalide");
  }

  await prisma.dish.createMany({ data: rows });
  revalidatePath("/dashboard/manager/menu");
  done(`${rows.length} plat(s) généré(s)`);
}
