"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";

export async function addExpenseAction(formData: FormData) {
  const user = await requireRole(["MANAGER","GERANT"]);
  const label = String(formData.get("label") || "").trim();
  const amount = Math.max(0, parseInt(String(formData.get("amount") || "0"), 10) || 0);
  const dateRaw = String(formData.get("date") || "");
  const incurredAt = dateRaw ? new Date(dateRaw + "T12:00:00") : new Date();
  if (!label || amount <= 0) redirect("/dashboard/manager/stats?error=" + encodeURIComponent("Libellé et montant requis."));
  await prisma.expense.create({ data: { label, amount, incurredAt, restaurantId: user.restaurantId! } });
  revalidatePath("/dashboard/manager/stats");
  redirect("/dashboard/manager/stats?ok=" + encodeURIComponent("Dépense enregistrée."));
}
