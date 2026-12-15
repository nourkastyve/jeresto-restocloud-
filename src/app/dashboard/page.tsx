import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function DashboardIndex() {
  const user = await getSession();
  if (!user) redirect("/login");
  const map: Record<string,string> = {
    SUPER_ADMIN: "/admin",
    GERANT: "/dashboard/gerant",
    MANAGER: "/dashboard/manager/orders",
    SERVEUR: "/dashboard/serveur",
    CUISINIER: "/dashboard/cuisinier",
  };
  redirect(map[user.role] || "/login");
}
