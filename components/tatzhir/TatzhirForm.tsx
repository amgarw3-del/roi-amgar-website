"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";

const field = "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-base";
const NAVY = "var(--color-navy, #06415D)";

function todayIsrael() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
}

/** לוח חתימה: אצבע בטלפון, עכבר או עט במחשב */
function SignaturePad({ onChange }: { onChange: (hasInk: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const inked = useRef(0);

  useEffect(() => {
    const c = canvas.current!;
    const fit = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      const ctx = c.getContext("2d")!;
      ctx.scale(dpr, dpr);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = "#0b1a5c";
      inked.current = 0;
      onChange(false);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [onChange]);

  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    canvas.current!.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = pos(e);
    const ctx = canvas.current!.getContext("2d")!;
    ctx.beginPath();
    ctx.arc(last.current.x, last.current.y, 1.2, 0, Math.PI * 2);
    ctx.fillStyle = "#0b1a5c";
    ctx.fill();
  };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current || !last.current) return;
    e.preventDefault();
    const p = pos(e);
    const ctx = canvas.current!.getContext("2d")!;
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    inked.current += Math.hypot(p.x - last.current.x, p.y - last.current.y);
    last.current = p;
    if (inked.current > 40) onChange(true);
  };
  const up = () => {
    drawing.current = false;
    last.current = null;
  };
  const clear = () => {
    const c = canvas.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    inked.current = 0;
    onChange(false);
  };

  return (
    <div>
      <div className="relative rounded-lg border-2 border-dashed border-gray-400 bg-white">
        <canvas
          ref={canvas}
          data-signature
          className="block h-44 w-full touch-none select-none"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={up}
          aria-label="תיבת חתימה"
        />
        <span className="pointer-events-none absolute bottom-2 right-3 text-sm text-gray-400">חתמו כאן</span>
      </div>
      <button type="button" onClick={clear} className="mt-2 text-base font-semibold underline" style={{ color: NAVY }}>
        ניקוי וחתימה מחדש
      </button>
    </div>
  );
}

/** חותך את השוליים הריקים של החתימה ומחזיר PNG שקוף */
function signatureDataUrl(): string | null {
  const c = document.querySelector<HTMLCanvasElement>("canvas[data-signature]");
  if (!c) return null;
  const ctx = c.getContext("2d")!;
  const { width, height } = c;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const pad = 6;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);
  const out = document.createElement("canvas");
  out.width = maxX - minX + 1;
  out.height = maxY - minY + 1;
  out.getContext("2d")!.drawImage(c, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
  return out.toDataURL("image/png");
}

export default function TatzhirForm() {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const [hasInk, setHasInk] = useState(false);
  const [doneName, setDoneName] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    setError("");
    if (!hasInk) {
      setError("נא לחתום בתיבת החתימה");
      return;
    }
    const signature = signatureDataUrl();
    if (!signature) {
      setError("נא לחתום בתיבת החתימה");
      return;
    }
    setState("sending");
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      const res = await fetch("/api/tatzhir-garin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, signature }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      setDoneName(f.name);
      setState("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error && /[א-ת]/.test(err.message) ? err.message : "הטופס לא נשלח. אפשר לנסות שוב.");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div role="status" className="rounded-2xl bg-white p-8 text-center shadow">
        <div className="mb-3 text-5xl">✓</div>
        <h2 className="mb-2 text-2xl font-bold" style={{ color: NAVY }}>התצהיר נחתם ונשלח</h2>
        <p className="text-lg">תודה{doneName ? `, ${doneName}` : ""}. הטופס החתום הגיע לרב רועי אמגר, ואין צורך לעשות דבר נוסף.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="relative space-y-5 rounded-2xl bg-white p-5 shadow sm:p-7">
      <label className="block text-lg font-semibold">שם מלא
        <input className={field} name="name" required minLength={2} maxLength={60} autoComplete="name" />
      </label>
      <label className="block text-lg font-semibold">מספר תעודת זהות
        <input
          className={field}
          name="idNumber"
          required
          inputMode="numeric"
          pattern="[0-9]{5,9}"
          maxLength={9}
          autoComplete="off"
          dir="ltr"
          style={{ textAlign: "right" }}
          title="9 ספרות, כולל ספרת ביקורת"
        />
        <span className="mt-1 block text-sm font-normal text-gray-600">9 ספרות, כולל ספרת הביקורת</span>
      </label>
      <label className="block text-lg font-semibold">תאריך
        <input className={field} name="date" type="date" required defaultValue={todayIsrael()} />
      </label>
      <div>
        <p className="mb-2 text-lg font-semibold">חתימה</p>
        <SignaturePad onChange={setHasInk} />
      </div>
      <div aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>
        <label>אתר<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
      <button
        type="submit"
        disabled={state === "sending"}
        className="w-full rounded-lg px-6 py-4 text-lg font-bold text-white disabled:opacity-60"
        style={{ background: NAVY }}
      >
        {state === "sending" ? "שולח..." : "חתימה ושליחה"}
      </button>
      <p className="text-sm leading-relaxed text-gray-600">
        בלחיצה על &quot;חתימה ושליחה&quot; נוצר הטופס המקורי עם הפרטים והחתימה, ונשלח ישירות לרב רועי אמגר.
        הפרטים לא נשמרים באתר.
      </p>
    </form>
  );
}
