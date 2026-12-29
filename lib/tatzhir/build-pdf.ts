import { readFile } from "fs/promises";
import path from "path";
import { PDFDocument, rgb, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

/**
 * תצהיר חבר גרעין משימתי 2027 — מילוי הטופס המקורי (PDF של משרד ההתיישבות).
 * לא נשמר שום דבר: ה-PDF נבנה בזיכרון ונשלח במייל בלבד.
 */

const ASSETS = path.join(process.cwd(), "lib", "tatzhir", "assets");

export type TatzhirInput = {
  name: string;
  idNumber: string; // 9 ספרות
  dateText: string; // dd/mm/yyyy
  signaturePng: Uint8Array;
};

/**
 * סידור חזותי לעברית: מחזיר את הטקסט בסדר שבו הוא מצויר משמאל לימין.
 * קטעים עבריים מתהפכים, מספרים ואותיות לטיניות נשארים בסדרם.
 */
export function visualRtl(text: string): string {
  const runs = text.match(/[A-Za-z0-9.@/]+|[^A-Za-z0-9.@/]+/g) ?? [];
  return runs
    .map((r) => (/^[A-Za-z0-9.@/]+$/.test(r) ? r : [...r].reverse().join("")))
    .reverse()
    .join("");
}

type Font = ReturnType<typeof fontkit.create>;
type GlyphPath = { translate(x: number, y: number): GlyphPath; scale(x: number, y: number): GlyphPath; toSVG(): string };
type Run = { glyphs: { codePoints: number[]; path: unknown }[]; positions: { xAdvance: number; xOffset: number; yOffset: number }[] };

// fontkit מסדר עברית מימין לשמאל בעצמו. כאן הסדר כבר חזותי, ולכן נועלים את הכיוון על משמאל לימין.
const layoutLtr = (font: Font, text: string): Run =>
  (font.layout as unknown as (t: string, f: object, s?: string, l?: string, d?: string) => Run)(visualRtl(text), {}, undefined, undefined, "ltr");

/** סדר הגליפים כפי שיצוירו משמאל לימין (לבדיקה) */
export function drawOrder(font: Font, text: string): number[] {
  const run = layoutLtr(font, text);
  return run.glyphs.map((g) => g.codePoints[0]);
}

/**
 * מצייר את הטקסט כקווי מתאר (וקטורים) ולא כטקסט. כך שום תוכנת PDF לא "מתקנת" את הכיוון,
 * והעברית נראית נכון בכל מכשיר. הסדר נקבע כאן, והכיוון של fontkit ננעל על משמאל לימין.
 */
function drawCentered(page: PDFPage, font: Font, text: string, cx: number, y: number, maxW: number, size: number) {
  const run = layoutLtr(font, text);
  const upm = font.unitsPerEm;
  const total = run.positions.reduce((a, p) => a + p.xAdvance, 0);
  let s = size;
  while (s > 7 && (total * s) / upm > maxW) s -= 0.5;
  const scale = s / upm;
  let x = 0;
  const parts: string[] = [];
  run.glyphs.forEach((g, i) => {
    const pos = run.positions[i];
    const d = (g.path as GlyphPath).translate(x + pos.xOffset, pos.yOffset).scale(1, -1).toSVG();
    if (d) parts.push(d);
    x += pos.xAdvance;
  });
  const width = total * scale;
  page.drawSvgPath(parts.join(" "), { x: cx - width / 2, y, scale, color: rgb(0.05, 0.1, 0.35), borderWidth: 0 });
}

// קואורדינטות בנקודות PDF (ראשית בפינה השמאלית התחתונה, גובה העמוד 841.92)
const H = 841.92;
const top = (yFromTop: number) => H - yFromTop;

export async function buildTatzhirPdf(input: TatzhirInput): Promise<Uint8Array> {
  const [formBytes, fontBytes] = await Promise.all([
    readFile(path.join(ASSETS, "tatzhir-garin-2027.pdf")),
    readFile(path.join(ASSETS, "FrankRuhlLibre-Medium.ttf")),
  ]);
  const doc = await PDFDocument.load(formBytes);
  const font = fontkit.create(fontBytes);
  const page = doc.getPage(0);
  const name = input.name;

  // שורה ראשונה: "אני הח"מ ____ בעל/ת תעודת זהות מספר ____ מצהיר/ה בזאת"
  drawCentered(page, font, name, 427, top(162.5), 64, 12);
  drawCentered(page, font, input.idNumber, 249, top(162.5), 60, 12);

  // שורת החתימה: שם | מס' ת.ז. | חתימה | תאריך
  drawCentered(page, font, name, 420, top(351), 110, 12);
  drawCentered(page, font, input.idNumber, 322.5, top(351), 62, 11.5);
  drawCentered(page, font, input.dateText, 148, top(351), 70, 11.5);

  const sig = await doc.embedPng(input.signaturePng);
  const boxW = 92;
  const boxH = 40;
  const scale = Math.min(boxW / sig.width, boxH / sig.height);
  const w = sig.width * scale;
  const h = sig.height * scale;
  page.drawImage(sig, { x: 232.5 - w / 2, y: top(358), width: w, height: h });

  doc.setTitle(`תצהיר חבר גרעין משימתי 2027 - ${input.name}`);
  doc.setProducer("haravroiamgar.com");
  return doc.save();
}
