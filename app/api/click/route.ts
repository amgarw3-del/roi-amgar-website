import { NextRequest, NextResponse, after } from "next/server";
import { allow, parseAttribution, sendToSheet } from "@/lib/leads";

export const maxDuration = 30;

/** לחיצה על וואטסאפ או טלפון. בלי פרטים אישיים, רק קוד פנייה ומקור. */
export async function POST(req: NextRequest) {
  if (!allow(req, "click", 30)) return new NextResponse(null, { status: 429 });
  const body = await req.json().catch(() => null);
  const code = typeof body?.code === "string" ? body.code : "";
  if (!/^[A-Z]-\d{4}$/.test(code)) return new NextResponse(null, { status: 400 });
  const click = {
    type: "click" as const,
    id: `C-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
    code,
    channel: body.channel === "phone" ? "phone" : "whatsapp",
    attribution: parseAttribution(body.attribution),
  };
  after(() => sendToSheet(click));
  return new NextResponse(null, { status: 204 });
}
