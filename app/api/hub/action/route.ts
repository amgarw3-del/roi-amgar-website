import { NextResponse, type NextRequest } from "next/server";
import { adminClient } from "@/sanity/client";
import { triggerWeeklyDivreiAfterPublish } from "@/lib/trigger-weekly-divrei";
import { hubAuthorized } from "@/lib/hub";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  if (!hubAuthorized(req)) return NextResponse.json({ ok: false, message: "unauthorized" }, { status: 401 });
  const { actionId, params } = await req.json().catch(() => ({}));

  try {
    if (actionId === "approve-draft" && params?.id) {
      const doc = await adminClient.fetch<{ _type: string; status: string } | null>(
        `*[_id == $id][0]{_type, status}`, { id: String(params.id) });
      if (!doc || doc._type !== "divarTora" || doc.status !== "draft") {
        return NextResponse.json({ ok: false, message: "לא נמצאה טיוטה" }, { status: 404 });
      }
      await adminClient.patch(String(params.id)).set({ status: "published", publishedAt: new Date().toISOString() }).commit();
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
  } catch (e) {
    return NextResponse.json({ ok: false, message: e instanceof Error ? e.message : "שגיאה" }, { status: 500 });
  }
}
