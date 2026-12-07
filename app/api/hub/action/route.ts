import { NextResponse, type NextRequest } from "next/server";
import { adminClient } from "@/sanity/client";
import { triggerWeeklyDivreiAfterPublish } from "@/lib/trigger-weekly-divrei";
import { hubAuthorized } from "@/lib/hub";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  if (!hubAuthorized(req)) return NextResponse.json({ ok: false, message: "unauthorized" }, { status: 401 });
  const { actionId, params } = await req.json().catch(() => ({}));

  if (actionId === "approve-draft" && params?.id) {
    await adminClient.patch(params.id).set({ status: "published", publishedAt: new Date().toISOString() }).commit();
    triggerWeeklyDivreiAfterPublish();
    return NextResponse.json({ ok: true, message: "פורסם באתר. ההפצה תופעל אם יש אירוע קרוב." });
  }

  if (actionId === "weekly-dry") {
    const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.haravroiamgar.com").replace(/\/$/, "");
    const r = await fetch(`${site}/api/cron/weekly-divrei?dry=true`, { headers: { authorization: `Bearer ${process.env.CRON_SECRET?.trim()}` } });
    const j = await r.json().catch(() => ({}));
    // בריצת dry, event הוא אובייקט NextEvent; בריצה אמיתית הוא מחרוזת
    const evName = typeof j.event === "string" ? j.event : j.event?.nameHebrew;
    return NextResponse.json({ ok: r.ok, message: `ניסיון: ${j.status ?? r.status}${evName ? ` · ${evName}` : ""}` });
  }
  return NextResponse.json({ ok: false, message: `פעולה לא מוכרת: ${actionId}` }, { status: 400 });
}
