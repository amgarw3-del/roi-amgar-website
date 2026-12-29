"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";

const field = "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-base";
const NAVY = "var(--color-navy, #06415D)";

function todayIsraelText() {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());
}

const INK = "#14247a"; // כחול של עט כדורי

/**
 * לוח חתימה שמתנהג כמו עט: הקו מתעבה כשמאטים ומצטמצם כשממהרים,
 * והמסלול מוחלק בעקומות. ציור ברזולוציה כפולה לפחות, כדי שהחתימה תהיה חדה ב-PDF.
 */
function SignaturePad({ onChange }: { onChange: (hasInk: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pts = useRef<{ x: number; y: number }[]>([]);
  const last = useRef<{ x: number; y: number; t: number; w: number; v: number } | null>(null);
  const inked = useRef(0);
  const MIN_W = 0.9;
  const MAX_W = 3.4;

  useEffect(() => {
    const c = canvas.current!;
    const fit = () => {
      const r = c.getBoundingClientRect();
      const scale = Math.max(2, window.devicePixelRatio || 1);
      c.width = Math.round(r.width * scale);
      c.height = Math.round(r.height * scale);
      const ctx = c.getContext("2d")!;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.fillStyle = INK;
      inked.current = 0;
      onChange(false);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [onChange]);

  const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number) => {
    ctx.beginPath();
    ctx.arc(x, y, w / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  // מצייר קטע מוחלק (בזייה ריבועית) עם עובי משתנה בהדרגה
  const stroke = (from: { x: number; y: number }, ctrl: { x: number; y: number }, to: { x: number; y: number }, w0: number, w1: number) => {
    const ctx = canvas.current!.getContext("2d")!;
    const len = Math.hypot(ctrl.x - from.x, ctrl.y - from.y) + Math.hypot(to.x - ctrl.x, to.y - ctrl.y);
    const steps = Math.max(2, Math.ceil(len / 0.4));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
      dot(ctx, a * from.x + b * ctrl.x + c * to.x, a * from.y + b * ctrl.y + c * to.y, w0 + (w1 - w0) * t);
    }
  };

  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    canvas.current!.setPointerCapture(e.pointerId);
    const p = pos(e);
    const w = (MIN_W + MAX_W) / 2;
    pts.current = [p];
    last.current = { ...p, t: e.timeStamp, w, v: 0 };
    dot(canvas.current!.getContext("2d")!, p.x, p.y, w * 0.8);
  };

  const move = (e: React.PointerEvent) => {
    if (!last.current) return;
    e.preventDefault();
    const events = typeof e.nativeEvent.getCoalescedEvents === "function" ? e.nativeEvent.getCoalescedEvents() : [];
    const list = events.length ? events : [e.nativeEvent];
    const r = canvas.current!.getBoundingClientRect();
    for (const ev of list) {
      const p = { x: ev.clientX - r.left, y: ev.clientY - r.top };
      const prev: { x: number; y: number; t: number; w: number; v: number } = last.current!;
      const dist = Math.hypot(p.x - prev.x, p.y - prev.y);
      if (dist < 0.6) continue;
      const dt = Math.max(1, ev.timeStamp - prev.t);
      const v = 0.75 * prev.v + 0.25 * (dist / dt); // מהירות מוחלקת (פיקסלים למילישנייה)
      let target = Math.max(MIN_W, MAX_W - v * 1.6);
      if (ev.pointerType === "pen" && ev.pressure > 0) target = MIN_W + (MAX_W - MIN_W) * Math.min(1, ev.pressure * 1.2);
      const w: number = prev.w * 0.65 + target * 0.35;

      const q = pts.current;
      q.push(p);
      if (q.length >= 3) {
        const [p0, p1, p2] = q.slice(-3);
        const m0 = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
        const m1 = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        stroke(m0, p1, m1, prev.w, w);
      } else {
        stroke(prev, { x: (prev.x + p.x) / 2, y: (prev.y + p.y) / 2 }, p, prev.w, w);
      }
      inked.current += dist;
      last.current = { ...p, t: ev.timeStamp, w, v };
    }
    if (inked.current > 40) onChange(true);
  };

  const up = () => {
    const q = pts.current;
    if (last.current && q.length >= 2) {
      const [p1, p2] = q.slice(-2);
      const m = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      stroke(m, p2, p2, last.current.w, last.current.w * 0.7);
    }
    last.current = null;
    pts.current = [];
  };

  const clear = () => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.restore();
    inked.current = 0;
    onChange(false);
  };

  return (
    <div>
      <div className="relative rounded-lg border-2 border-dashed border-gray-400 bg-white">
        <canvas
          ref={canvas}
          data-signature
          className="block h-48 w-full touch-none select-none"
          style={{ cursor: "crosshair" }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          aria-label="תיבת חתימה"
        />
        <span className="pointer-events-none absolute bottom-2 right-3 text-sm text-gray-400">חתמו כאן באצבע או בעכבר</span>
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
  const [todayText, setTodayText] = useState("");
  useEffect(() => setTodayText(todayIsraelText()), []);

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
      <div className="text-lg">
        <span className="font-semibold">תאריך החתימה: </span>
        <span dir="ltr">{todayText}</span>
        <span className="mt-1 block text-sm text-gray-600">התאריך נקבע אוטומטית לפי יום החתימה</span>
      </div>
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
