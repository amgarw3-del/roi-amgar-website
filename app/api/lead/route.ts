import { NextRequest, NextResponse } from "next/server";
import { allow, parseLead, savePending, sendToSheet } from "@/lib/leads";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  if (!allow(req, "lead", 6)) {
    return NextResponse.json({ error: "נשלחו יותר מדי פניות. אפשר לכתוב לי בוואטסאפ." }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "הבקשה לא תקינה" }, { status: 400 });
  }
  // שדה מלכודת שאדם לא רואה: עונים כרגיל ולא שומרים
  if (body.website) return NextResponse.json({ ok: true });

  const lead = parseLead(body);
  if ("error" in lead) return NextResponse.json(lead, { status: 400 });

  if (!(await sendToSheet(lead))) {
    try {
      await savePending(lead);
    } catch {
      console.error("leads: backup failed", lead.id);
      return NextResponse.json({ error: "הפנייה לא נקלטה. אפשר לשלוח לי אותה בוואטסאפ." }, { status: 502 });
    }
  }
  return NextResponse.json({ ok: true, id: lead.id });
}
