import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { allow } from "@/lib/leads";
import { buildTatzhirPdf } from "@/lib/tatzhir/build-pdf";
import { validIsraeliId } from "@/lib/tatzhir/validate";

export const runtime = "nodejs";
export const maxDuration = 30;

// לאן נשלח התצהיר החתום. אפשר לשנות ב-Vercel דרך TATZHIR_TO_EMAIL.
const DEFAULT_TO = "amgarw3@gmail.com";

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f<>]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";

function israelToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
}

export async function POST(req: NextRequest) {
  if (!allow(req, "tatzhir", 10)) {
    return NextResponse.json({ error: "נשלחו יותר מדי טפסים מהמכשיר הזה. אפשר לנסות שוב בעוד שעה." }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "הבקשה לא תקינה" }, { status: 400 });
  }
  // שדה מלכודת לבוטים
  if (body.website) return NextResponse.json({ ok: true });

  const name = clean(body.name, 60);
  if (name.length < 2 || !/[א-תA-Za-z]/.test(name)) {
    return NextResponse.json({ error: "נא לכתוב שם מלא" }, { status: 400 });
  }
  const idNumber = validIsraeliId(clean(body.idNumber, 20));
  if (!idNumber) {
    return NextResponse.json({ error: "מספר תעודת הזהות לא תקין. כדאי לבדוק שוב את הספרות." }, { status: 400 });
  }
  const date = clean(body.date, 10) || israelToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "התאריך לא תקין" }, { status: 400 });
  }
  const [y, m, d] = date.split("-");
  const dateText = `${d}/${m}/${y}`;

  const sig = typeof body.signature === "string" ? body.signature : "";
  const m64 = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(sig);
  const signaturePng = m64 ? Buffer.from(m64[1], "base64") : null;
  if (!signaturePng || signaturePng.length < 200 || signaturePng.length > 600_000) {
    return NextResponse.json({ error: "נא לחתום בתיבת החתימה" }, { status: 400 });
  }

  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.trim();
  if (!user || !pass) {
    console.error("tatzhir: mail not configured");
    return NextResponse.json({ error: "הטופס עוד לא מחובר לשליחה. הפרטים לא נשלחו, אפשר לנסות שוב מאוחר יותר." }, { status: 503 });
  }

  let pdf: Uint8Array;
  try {
    pdf = await buildTatzhirPdf({ name, idNumber, dateText, signaturePng });
  } catch (e) {
    console.error("tatzhir: pdf failed", e instanceof Error ? e.name : "error");
    return NextResponse.json({ error: "לא הצלחנו להכין את הטופס. אפשר לנסות לחתום שוב." }, { status: 500 });
  }

  const to = process.env.TATZHIR_TO_EMAIL?.trim() || DEFAULT_TO;
  const safeName = name.replace(/[\\/:*?"|]+/g, "").trim();
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  try {
    const transporter = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
    await transporter.sendMail({
      from: `"תצהירי גרעין סיגלהיות" <${user}>`,
      to,
      subject: `תצהיר חבר גרעין 2027 חתום – ${safeName}`,
      text: `${name} חתם/ה על תצהיר חבר גרעין משימתי 2027 בתאריך ${dateText}.\nהטופס החתום מצורף כ-PDF.`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;text-align:right;line-height:1.7">
        <p><strong>${esc(name)}</strong> חתם/ה על תצהיר חבר גרעין משימתי 2027.</p>
        <p>תאריך החתימה: ${dateText}</p>
        <p>הטופס החתום מצורף כ-PDF.</p></div>`,
      attachments: [
        { filename: `תצהיר גרעין 2027 - ${safeName}.pdf`, content: Buffer.from(pdf), contentType: "application/pdf" },
      ],
    });
  } catch (e) {
    console.error("tatzhir: send failed", e instanceof Error ? e.name : "error");
    return NextResponse.json({ error: "הטופס לא נשלח בגלל תקלה. אפשר לנסות שוב בעוד דקה." }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
