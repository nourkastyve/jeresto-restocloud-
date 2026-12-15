"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { nowPlusHours } from "@/lib/utils";
import { setTableSessionCookie } from "@/lib/session";

export async function startSessionAction(formData: FormData) {
  const tableToken = String(formData.get("tableToken") || "");
  const name = String(formData.get("name") || "").trim();
  if (name.length < 2) redirect(`/t/${tableToken}?error=${encodeURIComponent("Nom trop court.")}`);

  const table = await prisma.table.findUnique({ where: { qrToken: tableToken } });
  if (!table) redirect("/");

  const expiresAt = nowPlusHours(4);
  const session = await prisma.tableSession.create({
    data: {
      customerName: name,
      restaurantId: table.restaurantId,
      tableId: table.id,
      expiresAt,
    },
  });
  await setTableSessionCookie(session.token, expiresAt);
  redirect(`/t/${tableToken}/menu`);
}
