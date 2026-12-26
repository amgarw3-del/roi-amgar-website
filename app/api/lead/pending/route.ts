import { NextRequest, NextResponse } from "next/server";
import { adminClient } from "@/sanity/client";
import { leadsAuthorized } from "@/lib/leads";

/** הגיליון מושך פניות שלא נקלטו, ומאשר ב-ack אחרי שרשם אותן. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!leadsAuthorized(body?.secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ack: string[] = Array.isArray(body.ack)
    ? body.ack.filter((x: unknown): x is string => typeof x === "string" && /^L-[0-9a-f-]{36}$/.test(x))
    : [];
  for (const id of ack) await adminClient.delete(`private.${id}`);

  const docs = await adminClient.fetch<{ payload: string }[]>(
    `*[_type == "pendingLead"] | order(_createdAt asc)[0...20]{payload}`,
  );
  return NextResponse.json({ ok: true, leads: docs.map((d) => JSON.parse(d.payload)) });
}
