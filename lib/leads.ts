import { createHash, timingSafeEqual } from "crypto";
import { adminClient } from "@/sanity/client";

export type Attribution = {
  source?: string; medium?: string; campaign?: string; term?: string;
  gclid?: string; gbraid?: string; wbraid?: string; fbclid?: string; landing?: string;
};
export type Lead = {
  type: "lead"; id: string; createdAt: string; name: string; phone: string;
  date: string; place: string; heard: string; attribution: Attribution;
};
export type Click = {
  type: "click"; id: string; createdAt: string; code: string; channel: string; attribution: Attribution;
};

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max) : "";

/** מספר ישראלי או בינלאומי בפורמט +972…, או null אם אינו תקין */
export function normalizePhone(raw: unknown): string | null {
  let d = clean(raw, 40).replace(/[^\d+]/g, "");
  if (d.startsWith("00")) d = "+" + d.slice(2);
  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("0")) d = "972" + d.slice(1);
  if (d.startsWith("9720")) d = "972" + d.slice(4);
  if (d.includes("+")) return null;
  if (d.startsWith("972")) return /^972([23489]\d{7}|[57]\d{8})$/.test(d) ? "+" + d : null;
  return /^[1-9]\d{8,14}$/.test(d) ? "+" + d : null;
}

export function parseAttribution(raw: unknown): Attribution {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: Attribution = {};
  for (const k of ["source", "medium", "campaign", "term", "gclid", "gbraid", "wbraid", "fbclid", "landing"] as const) {
    const v = clean(o[k], 250);
    if (v) out[k] = v;
  }
  return out;
}

export function parseLead(body: Record<string, unknown>): Lead | { error: string } {
  const name = clean(body.name, 80);
  const phone = normalizePhone(body.phone);
  if (name.length < 2) return { error: "נא לכתוב שם" };
  if (!phone) return { error: "מספר הטלפון לא תקין" };
  const date = clean(body.date, 10);
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "התאריך לא תקין" };
  return {
    type: "lead",
    id: `L-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
    name, phone, date,
    place: clean(body.place, 120),
    heard: clean(body.heard, 80),
    attribution: parseAttribution(body.attribution),
  };
}

/** שליחה לגיליון. Apps Script לא רואה כותרות, ולכן הסוד עובר בגוף הבקשה. */
export async function sendToSheet(payload: Lead | Click): Promise<boolean> {
  const url = process.env.LEADS_WEBHOOK_URL?.trim();
  const secret = process.env.LEADS_SECRET?.trim();
  if (!url || !secret) return false;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, ...payload }),
      redirect: "follow",
      signal: AbortSignal.timeout(12_000),
    });
    const data = await res.json();
    return data?.ok === true;
  } catch (e) {
    console.error("leads: sheet unreachable", e instanceof Error ? e.name : "error");
    return false;
  }
}

/** גיבוי: פנייה שלא נכנסה לגיליון נשמרת כמסמך פרטי, והגיליון מושך אותה אחר כך. */
export async function savePending(lead: Lead): Promise<void> {
  await adminClient.create({ _id: `private.${lead.id}`, _type: "pendingLead", payload: JSON.stringify(lead) });
}

export function leadsAuthorized(got: unknown): boolean {
  const secret = process.env.LEADS_SECRET?.trim();
  if (!secret || typeof got !== "string") return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(got), h(secret));
}

// הגבלת קצב לפי IP, בזיכרון של המופע. בולמת הצפה פשוטה, וה-honeypot מסנן את רוב הספאם.
const hits = new Map<string, { n: number; until: number }>();
export function allow(req: Request, bucket: string, max: number): boolean {
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "?";
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const k = `${bucket}:${ip}`;
  const h = hits.get(k);
  if (!h || h.until < now) { hits.set(k, { n: 1, until: now + 3_600_000 }); return true; }
  return ++h.n <= max;
}
