"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { getAttribution, track } from "@/lib/attribution";
import ContactLink from "./ContactLink";

type Copy = { title: string; text: string; button: string; thanksTitle: string; thanksText: string; privacy: string };
const field = "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-base";

export default function LeadForm({ copy }: { copy: Copy }) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const [noDate, setNoDate] = useState(false);

  // שומר את המקור כבר בכניסה, גם אם הזוג יחזור מחר
  useEffect(() => { getAttribution(); }, []);

  // הטופס מתכווץ אחרי השליחה והדף קופץ, ולכן מביאים את האישור למרכז המסך
  const thanks = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state === "done") thanks.current?.scrollIntoView({ block: "center" }); }, [state]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    setState("sending");
    setError("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, attribution: getAttribution() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (data.id) track("generate_lead", { transaction_id: data.id });
      setState("done");
    } catch (err) {
      setError(err instanceof Error && /[א-ת]/.test(err.message) ? err.message : "הפנייה לא נשלחה. אפשר לנסות שוב, או לכתוב לי בוואטסאפ.");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div ref={thanks} role="status" className="card p-6 text-center">
        <h2 className="mb-2 text-2xl font-bold" style={{ color: "var(--color-navy)" }}>{copy.thanksTitle}</h2>
        <p className="mb-5">{copy.thanksText}</p>
        <ContactLink channel="whatsapp" className="inline-block rounded-lg px-6 py-3 font-semibold" style={{ background: "#128C4B", color: "white" }}>
          שלחו לי וואטסאפ
        </ContactLink>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card relative space-y-4 p-6">
      <div>
        <h2 className="text-2xl font-bold" style={{ color: "var(--color-navy)" }}>{copy.title}</h2>
        <p>{copy.text}</p>
      </div>
      <label className="block">שם
        <input className={field} name="name" required minLength={2} maxLength={80} autoComplete="name" />
      </label>
      <label className="block">טלפון
        <input className={field} name="phone" type="tel" required maxLength={30} autoComplete="tel" dir="ltr" style={{ textAlign: "right" }} />
      </label>
      <div>
        <label className="block">תאריך החתונה (לא חובה)
          <input className={field} name="date" type="date" disabled={noDate} />
        </label>
        <label className="mt-1 flex items-center gap-2 text-base">
          <input type="checkbox" checked={noDate} onChange={(e) => setNoDate(e.target.checked)} /> עוד אין תאריך
        </label>
      </div>
      <label className="block">אולם או עיר (לא חובה)
        <input className={field} name="place" maxLength={120} />
      </label>
      <label className="block">איך שמעתם עליי? (לא חובה)
        <input className={field} name="heard" maxLength={80} />
      </label>
      <div aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>
        <label>אתר<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
      <button type="submit" disabled={state === "sending"} className="w-full rounded-lg px-6 py-3.5 text-lg font-semibold disabled:opacity-60" style={{ background: "var(--color-ochre)", color: "white" }}>
        {state === "sending" ? "שולח..." : copy.button}
      </button>
      <p className="text-sm leading-relaxed text-gray-600">{copy.privacy}</p>
    </form>
  );
}
