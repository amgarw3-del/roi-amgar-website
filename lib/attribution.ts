"use client";
import type { Attribution } from "./leads";

const KEY = "lead_src";
const MAX_AGE = 30 * 86_400_000;
const IDS = ["gclid", "gbraid", "wbraid", "fbclid"] as const;

function fromReferrer(): Pick<Attribution, "source" | "medium"> | null {
  try {
    const h = new URL(document.referrer).hostname;
    if (h.endsWith(location.hostname.replace(/^www\./, ""))) return null;
    if (/(^|\.)google\./.test(h)) return { source: "google", medium: "organic" };
    if (/facebook\.com$|fb\.com$/.test(h)) return { source: "facebook", medium: "referral" };
    if (/instagram\.com$/.test(h)) return { source: "instagram", medium: "referral" };
    if (/youtube\.com$/.test(h)) return { source: "youtube", medium: "referral" };
    if (/mit4mit\.co\.il$/.test(h)) return { source: "mit4mit", medium: "referral" };
    return { source: h, medium: "referral" };
  } catch {
    return null;
  }
}

/** המקור האחרון הידוע (30 יום). כניסה ישירה לא מוחקת מקור קודם. */
export function getAttribution(): Attribution {
  const q = new URLSearchParams(location.search);
  const now: Attribution = {};
  for (const k of IDS) { const v = q.get(k); if (v) now[k] = v; }
  const utm = q.get("utm_source");
  if (utm) {
    now.source = utm;
    now.medium = q.get("utm_medium") ?? undefined;
    now.campaign = q.get("utm_campaign") ?? undefined;
    now.term = q.get("utm_term") ?? undefined;
  } else if (now.gclid || now.gbraid || now.wbraid) {
    now.source = "google"; now.medium = "cpc";
  } else {
    Object.assign(now, fromReferrer() ?? {});
  }
  try {
    if (now.source) {
      now.landing = location.pathname;
      localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), a: now }));
      return now;
    }
    const old = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (old && Date.now() - old.at < MAX_AGE) return old.a;
  } catch { /* אחסון חסום בדפדפן */ }
  return { ...now, source: now.source ?? "direct", landing: location.pathname };
}

/** האות בקוד הפנייה: G גוגל ממומן, S חיפוש, F פייסבוק, I אינסטגרם, Y יוטיוב, K טיקטוק, T מתחתנים, W וואטסאפ, A אולם, D אחר */
export function sourceLetter(a: Attribution): string {
  if (a.gclid || a.gbraid || a.wbraid || (a.source === "google" && a.medium === "cpc")) return "G";
  return ({ google: "S", facebook: "F", instagram: "I", youtube: "Y", tiktok: "K", mit4mit: "T", whatsapp: "W", venue: "A" } as Record<string, string>)[a.source ?? ""] ?? "D";
}

type Gtag = (cmd: "event", name: string, params: Record<string, unknown>) => void;
/** אירוע ל-GA4, וגם המרה ל-Google Ads אם הוגדרו מזהה ותווית. */
export function track(event: "generate_lead" | "whatsapp_click" | "phone_click", params: Record<string, unknown> = {}) {
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  if (!gtag) return;
  gtag("event", event, { ...params, transport_type: "beacon" });
  const label = {
    generate_lead: process.env.NEXT_PUBLIC_ADS_LABEL_FORM,
    whatsapp_click: process.env.NEXT_PUBLIC_ADS_LABEL_WHATSAPP,
    phone_click: process.env.NEXT_PUBLIC_ADS_LABEL_PHONE,
  }[event];
  const ads = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
  if (ads && label) gtag("event", "conversion", { send_to: `${ads}/${label}`, ...params });
}
