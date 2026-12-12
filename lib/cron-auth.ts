import { timingSafeEqual, createHash } from "crypto";

const h = (s: string) => createHash("sha256").update(s).digest();

/**
 * בדיקת "Bearer CRON_SECRET" בזמן קבוע.
 * Vercel Cron שולח את הכותרת הזו אוטומטית כש-CRON_SECRET מוגדר.
 * נכשל סגור: בלי CRON_SECRET מוגדר, אף אחד לא עובר.
 */
export function cronAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  const got = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  return !!secret && timingSafeEqual(h(got), h(secret));
}
