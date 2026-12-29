import { readFile } from "fs/promises";
import path from "path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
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

/** סידור חזותי לעברית: pdf-lib מצייר משמאל לימין, ולכן הופכים את הקטעים העבריים ומשאירים מספרים ולטינית בסדרם. */
export function visualRtl(text: string): string {
  const runs = text.match(/[A-Za-z0-9.@]+|[^A-Za-z0-9.@]+/g) ?? [];
  return runs
    .map((r) => (/^[A-Za-z0-9.@]+$/.test(r) ? r : [...r].reverse().join("")))
    .reverse()
    .join("");
}

function drawCentered(page: PDFPage, font: PDFFont, text: string, cx: number, y: number, maxW: number, size: number) {
  let s = size;
  while (s > 7 && font.widthOfTextAtSize(text, s) > maxW) s -= 0.5;
  const w = font.widthOfTextAtSize(text, s);
  page.drawText(text, { x: cx - w / 2, y, size: s, font, color: rgb(0.05, 0.1, 0.35) });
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
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(fontBytes, { subset: true });
  const page = doc.getPage(0);

  const name = visualRtl(input.name);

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
