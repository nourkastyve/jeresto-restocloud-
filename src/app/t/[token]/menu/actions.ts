"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getTableSession } from "@/lib/session";
import { minutesSince } from "@/lib/utils";

export async function placeOrderAction(formData: FormData) {
  const tableToken = String(formData.get("tableToken") || "");
  const note = String(formData.get("note") || "").trim() || null;
  const session = await getTableSession();
  if (!session) redirect(`/t/${tableToken}?error=${encodeURIComponent("Session expirée. Scannez à nouveau le QR code.")}`);

  const table = await prisma.table.findUnique({ where: { qrToken: tableToken } });
  if (!table || table.id !== session.tableId) redirect(`/t/${tableToken}?error=${encodeURIComponent("Session invalide pour cette table.")}`);

  const dishes = await prisma.dish.findMany({ where: { restaurantId: table.restaurantId, available: true } });
  const items = dishes
    .map((d) => ({ dish: d, qty: Math.max(0, parseInt(String(formData.get(`qty_${d.id}`) || "0"), 10) || 0) }))
    .filter((x) => x.qty > 0);

  if (items.length === 0) redirect(`/t/${tableToken}/menu?error=${encodeURIComponent("Sélectionnez au moins un plat.")}`);

  const total = items.reduce((s, it) => s + it.qty * it.dish.price, 0);
  await prisma.order.create({
    data: {
      restaurantId: table.restaurantId,
      tableId: table.id,
      sessionId: session.id,
      customerName: session.customerName,
      note,
      total,
      status: "PENDING",
      items: {
        create: items.map((it) => ({
          dishId: it.dish.id,
          titleSnapshot: it.dish.title,
          priceSnapshot: it.dish.price,
          quantity: it.qty,
        })),
      },
    },
  });

  revalidatePath(`/t/${tableToken}/menu`);
  redirect(`/t/${tableToken}/menu?ok=${encodeURIComponent("Commande envoyée. En attente de validation.")}`);
}

export async function cancelMyOrderAction(orderId: string, tableToken: string) {
  const session = await getTableSession();
  if (!session) redirect(`/t/${tableToken}`);
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.sessionId !== session.id) redirect(`/t/${tableToken}/menu?error=${encodeURIComponent("Commande introuvable.")}`);
  if (order.status !== "PENDING") redirect(`/t/${tableToken}/menu?error=${encodeURIComponent("Commande déjà traitée, modification impossible.")}`);
  if (minutesSince(order.createdAt) > 5) redirect(`/t/${tableToken}/menu?error=${encodeURIComponent("Délai de 5 minutes dépassé.")}`);

  await prisma.order.delete({ where: { id: orderId } });
  revalidatePath(`/t/${tableToken}/menu`);
  redirect(`/t/${tableToken}/menu?ok=${encodeURIComponent("Commande annulée. Vous pouvez modifier votre choix.")}`);
}
