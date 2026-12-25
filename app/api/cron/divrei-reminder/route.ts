/**
 * app/api/cron/divrei-reminder/route.ts
 *
 * תזכורת בוואטסאפ לרב כשדברי התורה לשבת/חג הקרוב עוד לא אושרו.
 *
 * מתי: יומיים לפני האירוע (לפני שבת → יום חמישי; לפני חג → יום לפני ערב החג),
 * מהשעה DIVREI_REMINDER_HOUR_IL (שעון ישראל, ברירת מחדל 21) ואילך.
 * Vercel Cron עובד ב-UTC ולא מכיר שעון קיץ, לכן vercel.json מפעיל את הנתיב
 * בשתי שעות UTC (18:00 ו-19:00 = 21:00 בקיץ/בחורף), והנתיב עצמו בודק את השעה
 * בישראל. שינוי השעה: לשנות את DIVREI_REMINDER_HOUR_IL וגם את שעות הקרון ב-vercel.json.
 *
 * שולח רק אם יש טיוטות שעוד לא פורסמו לאירוע (status "draft").
 * אם ההודעה המאוחדת כבר יצאה, או שאין טיוטות — לא שולח כלום.
 * (אין בכלל תוכן לאירוע → כבר מטופל בהתראת "חסר תוכן" של weekly-divrei.)
 * תזכורת אחת לכל אירוע (נרשם ב-Sanity כ-cronAlertLog עם מזהה divreiReminder-...).
 *
 * Query params לבדיקה:
 *   ?dry=true          — לא שולח, מחזיר JSON עם הטקסט שהיה נשלח
 *   ?date=ISO          — סימולציה של זמן אחר (למשל 2027-01-07T19:30:00Z)
 *   ?force=true        — מדלג על בדיקת השעה (לבדיקה בלבד)
 *
 * Auth: header `authorization: Bearer ${CRON_SECRET}`
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@sanity/client";
import { cronAuthorized } from "@/lib/cron-auth";
import { getEventInWindow } from "@/lib/hebcal";
import { findAllDivreiTora, filterUnsent } from "@/lib/divrei-matcher";
import { sendGreenText, checkGreenStatus } from "@/lib/whatsapp-green-api";
import { withHeartbeat } from "@/lib/hub";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** שעת התזכורת בשעון ישראל (0-23). הגדרה אחת לשינוי. */
const REMINDER_HOUR_IL = Number(process.env.DIVREI_REMINDER_HOUR_IL ?? 21);

/** חלון: האירוע בעוד 24-48 שעות מהזמן הנוכחי = היום שאחרי מחר (האירוע מחושב מחצות UTC). */
const WINDOW_MIN = 24;
const WINDOW_MAX = 48;

function israelHour(d: Date): number {
  const h = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jerusalem",
    hour: "2-digit",
    hour12: false,
  }).format(d);
  return Number(h) % 24;
}

async function handle(req: NextRequest) {
  if (!cronAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = req.nextUrl.searchParams;
  const dryRun = q.get("dry") === "true";
  const force = q.get("force") === "true";
  const now = q.get("date") ? new Date(q.get("date")!) : new Date();

  const hourIL = israelHour(now);
  if (!force && hourIL < REMINDER_HOUR_IL) {
    return NextResponse.json({ status: "too-early", hourIL, reminderHour: REMINDER_HOUR_IL });
  }

  const sanity = createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production",
    token: process.env.SANITY_API_TOKEN,
    apiVersion: "2024-01-01",
    useCdn: false,
  });

  // פרשה וחג נבדקים בנפרד (שבת שחלה בחג = שתי הודעות נפרדות, ראה weekly-divrei)
  const events = [
    getEventInWindow(now, WINDOW_MIN, WINDOW_MAX, "parasha"),
    getEventInWindow(now, WINDOW_MIN, WINDOW_MAX, "holiday"),
  ].filter((e): e is NonNullable<typeof e> => e !== null);

  if (events.length === 0) {
    return NextResponse.json({ status: "no-event", now: now.toISOString() });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.haravroiamgar.com";
  const results: unknown[] = [];

  for (const event of events) {
    const logId = `divreiReminder-${event.eventKey}-${event.gregorianDate
      .toISOString()
      .slice(0, 10)}`.replace(/[^a-zA-Z0-9_-]/g, "-");

    const already = await sanity.fetch<string | null>(`*[_id == $id][0]._id`, { id: logId });
    if (already) {
      results.push({ event: event.nameHebrew, status: "already-reminded" });
      continue;
    }

    const params = { group: event.group, searchHints: event.searchHints };
    const [drafts, published] = await Promise.all([
      findAllDivreiTora(sanity, { ...params, status: "draft" }),
      findAllDivreiTora(sanity, params),
    ]);
    const unsentPublished = filterUnsent(published);

    let text: string | null = null;
    if (drafts.length > 0) {
      const list = drafts.map((d) => `• ${d.title}`).join("\n");
      text =
        `⏰ תזכורת: ${drafts.length} דברי תורה ל${event.nameHebrew} עוד מחכים לאישור:\n` +
        `${list}\n\n` +
        `לאישור: ${siteUrl}/admin/content/divrei-tora\n` +
        `ברגע שכולם יאושרו תצא הודעה אחת עם כל דברי התורה.`;
    }

    if (!text) {
      results.push({
        event: event.nameHebrew,
        status: "nothing-to-remind",
        unsentPublished: unsentPublished.length,
      });
      continue;
    }

    if (dryRun) {
      results.push({ event: event.nameHebrew, status: "dry-run", text, drafts: drafts.length });
      continue;
    }

    let sent = false;
    let detail: string;
    try {
      const st = await checkGreenStatus();
      if (!st.ok) {
        detail = `not-connected (state: ${st.state})`;
      } else {
        const r = await sendGreenText(text);
        sent = r.ok;
        detail = r.ok ? "sent (green-api)" : `failed (${r.status}): ${r.body.slice(0, 200)}`;
      }
    } catch (e) {
      detail = `error: ${e instanceof Error ? e.message : String(e)}`;
    }

    if (sent) {
      await sanity.createIfNotExists({
        _id: logId,
        _type: "cronAlertLog",
        eventKey: `reminder-${event.eventKey}`,
        eventName: event.nameHebrew,
        sentAt: new Date().toISOString(),
      });
    }

    results.push({ event: event.nameHebrew, status: sent ? "reminded" : "failed", detail });
  }

  return NextResponse.json({ status: "done", hourIL, results });
}

export const GET = withHeartbeat("divrei-reminder", handle);
