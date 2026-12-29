/** בדיקת ספרת ביקורת של תעודת זהות ישראלית */
export function validIsraeliId(raw: string): string | null {
  const d = raw.replace(/\D/g, "");
  if (d.length < 5 || d.length > 9) return null;
  const id = d.padStart(9, "0");
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let n = Number(id[i]) * ((i % 2) + 1);
    if (n > 9) n -= 9;
    sum += n;
  }
  return sum % 10 === 0 ? id : null;
}
