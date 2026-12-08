import { NextResponse, type NextRequest } from "next/server";
import { adminClient } from "@/sanity/client";
import { getEventInWindow } from "@/lib/hebcal";
import { findAllDivreiTora, filterUnsent } from "@/lib/divrei-matcher";
import { checkGreenStatus } from "@/lib/whatsapp-green-api";
import { hubAuthorized } from "@/lib/hub";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(req: NextRequest) {
  if (!hubAuthorized(req)) return NextResponse.json({ ok: false }, { status: 401 });
  const now = new Date();
  const checks: unknown[] = [];
  const lines: { text: string; level?: string; href?: string; header?: boolean }[] = [];

  const parasha = getEventInWindow(now, 0, 336, "parasha");
  const holiday = getEventInWindow(now, 0, 336, "holiday");
  const events = [
    { ev: parasha, key: "next-parasha" },
    { ev: holiday && parasha && holiday.eventKey === parasha.eventKey ? null : holiday, key: "next-holiday" },
  ];
  for (const { ev, key } of events) {
    if (!ev) continue;
    const all = await findAllDivreiTora(adminClient, { group: ev.group, searchHints: ev.searchHints });
    const unsent = filterUnsent(all, {});
    const hours = Math.round(ev.hoursUntil);
    const level = all.length ? "ok" : hours <= 54 ? "error" : hours <= 96 ? "warn" : "ok";
    checks.push({ key, label: `דבר תורה ל${ev.nameHebrew}`, level,
      detail: all.length ? `${all.length} מוכנים, ${all.length - unsent.length} נשלחו` : `אין עדיין (בעוד ${hours} שעות)` });
    lines.push({ text: `${ev.nameHebrew} — בעוד ${hours} שעות`, header: true });
    all.forEach(d => lines.push({ text: `${d.title}${d.lastSentAt ? " ✓ נשלח" : ""}` }));
  }

  try {
    const g = await checkGreenStatus();
    // No parseable state (e.g. rate-limited when another system checked the same instance) is not proof of a disconnect.
    const noAnswer = !g.state || g.state === "unknown";
    checks.push({ key: "whatsapp", label: "וואטסאפ (Green API)", level: g.ok ? "ok" : noAnswer ? "unknown" : "error", detail: g.ok ? undefined : noAnswer ? "לא התקבלה תשובה מ-Green API" : `מצב: ${g.state}` });
  } catch (e) {
    checks.push({ key: "whatsapp", label: "וואטסאפ (Green API)", level: "unknown", detail: e instanceof Error ? e.message : "לא מוגדר" });
  }

  const drafts = await adminClient.fetch<{ _id: string; title: string; teaser?: string; _createdAt: string }[]>(
    `*[_type == "divarTora" && status == "draft"] | order(_createdAt desc)[0...20]{_id, title, teaser, _createdAt}`);

  return NextResponse.json({
    system: "site", label: "האתר ודברי התורה", generatedAt: now.toISOString(), checks,
    cards: [{ key: "next", title: "השבת/החג הקרוב", lines }],
    approvals: drafts.map(d => ({
      id: d._id, kind: "דבר תורה", title: d.title, preview: d.teaser, createdAt: d._createdAt,
      actions: [{ id: "approve-draft", label: "פרסם באתר", confirm: `לפרסם את "${d.title}" ולהפעיל הפצה?`, params: { id: d._id } }],
    })),
    actions: [{ id: "weekly-dry", label: "בדיקת הפצה (ניסיון)" }],
  });
}
