const PHONE = "972504305525";

export function buildLectureInquiryUrl(lectureName?: string): string {
  const lines = [
    "שלום הרב רועי, התעניינתי בהזמנת הרצאה דרך האתר.",
    lectureName ? `נושא ההרצאה: ${lectureName}` : "",
    "מסגרת: ",
    "תאריך מבוקש: ",
    "אשמח לפרטים נוספים. תודה!",
  ].filter(Boolean);
  return `https://wa.me/${PHONE}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildGeneralInquiryUrl(): string {
  const text = "שלום הרב רועי, אשמח לפרטים נוספים.";
  return `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;
}

export function buildWeddingInquiryUrl(code?: string): string {
  const lines = [
    "שלום הרב רועי, ראינו את האתר שלך. אנחנו מתחתנים ורצינו לשמוע קצת איך זה עובד.",
    "תאריך (אם כבר יש): ",
    "מקום (אם כבר יש): ",
    code ? `קוד פנייה: ${code}` : "",
  ].filter(Boolean);
  return `https://wa.me/${PHONE}?text=${encodeURIComponent(lines.join("\n"))}`;
}
