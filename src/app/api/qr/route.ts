import { NextRequest } from "next/server";
import QRCode from "qrcode";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) return new Response("Missing token", { status: 400 });
  const origin = process.env.NEXT_PUBLIC_BASE_URL || req.nextUrl.origin;
  const url = `${origin}/t/${token}`;
  const png = await QRCode.toBuffer(url, { type: "png", width: 512, margin: 1, color: { dark: "#1d1d1f", light: "#ffffff" } });
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" } });
}
