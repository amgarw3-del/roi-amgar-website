import { type NextRequest } from "next/server";
import { timingSafeEqual, createHash } from "crypto";

const h = (s: string) => createHash("sha256").update(s).digest();

export function hubAuthorized(req: Request): boolean {
  const token = process.env.HUB_TOKEN?.trim();
  const got = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  return !!token && timingSafeEqual(h(got), h(token));
}

/** Fire-and-forget heartbeat to the hub; never throws. */
export async function reportRun(job: string, ok: boolean, summary?: string) {
  const url = process.env.HUB_URL?.trim(), token = process.env.HUB_TOKEN?.trim();
  if (!url || !token) return;
  try {
    await fetch(`${url.replace(/\/$/, "")}/api/heartbeat`, {
      method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ system: "site", job, ok, summary }), signal: AbortSignal.timeout(3000),
    });
  } catch { /* hub down must never break a cron */ }
}

type Handler = (req: NextRequest) => Promise<Response>;
/** Wraps a cron GET: runs it, then reports ok/status. Dry/preview/testSend runs and unauthorized calls are not reported. */
export function withHeartbeat(job: string, handler: Handler): Handler {
  return async req => {
    const res = await handler(req);
    const q = req.nextUrl.searchParams;
    if (res.status === 401 || q.get("dry") === "true" || q.get("preview") === "true" || q.get("testSend") === "true") return res;
    let summary: string | undefined;
    try { const j = await res.clone().json(); summary = String(j.status ?? j.message ?? j.error ?? "").slice(0, 200) || undefined; } catch {}
    await reportRun(job, res.status < 400, summary);
    return res;
  };
}
