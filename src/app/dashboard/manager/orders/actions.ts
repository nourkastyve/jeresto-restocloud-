"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";

const allowed: Record<string, string[]> = {
  PENDING: ["ACCEPTED", "REFUSED"],
  ACCEPTED: ["PREPARING"],
  PREPARING: ["READY"],
  READY: ["SERVED"],
};

export async function updateOrderStatusAction(orderId: string, status: string) {
  const user = await requireRole(["MANAGER","GERANT","SERVEUR","CUISINIER"]);
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.restaurantId !== user.restaurantId) return;

  // Role rules: server/manager can accept/refuse/serve; cook can move accepted->preparing->ready; manager/gerant can do all.
  const role = user.role;
  const canAcceptRefuse = ["SERVEUR","MANAGER","GERANT"].includes(role);
  const canKitchen = ["CUISINIER","MANAGER","GERANT"].includes(role);
  const canServe = ["SERVEUR","MANAGER","GERANT"].includes(role);

  if ((status === "ACCEPTED" || status === "REFUSED") && !canAcceptRefuse) return;
  if ((status === "PREPARING" || status === "READY") && !canKitchen) return;
  if (status === "SERVED" && !canServe) return;
  if (!(allowed[order.status] || []).includes(status)) return;

  const data: any = { status };
  const now = new Date();
  if (status === "ACCEPTED") data.acceptedAt = now;
  if (status === "REFUSED") data.refusedAt = now;
  if (status === "SERVED") data.servedAt = now;
  if (status === "ACCEPTED" || status === "REFUSED") data.validatedAt = now;
  await prisma.order.update({ where: { id: orderId }, data });
  revalidatePath("/dashboard/manager/orders");
  revalidatePath("/dashboard/serveur");
  revalidatePath("/dashboard/cuisinier");
}
