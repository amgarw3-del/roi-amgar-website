import { client, queries } from "@/sanity/client";
import TestimonialCard from "@/components/lectures/TestimonialCard";
import GalleryGrid from "@/components/lectures/GalleryGrid";
import ChuppahVideo from "@/components/ChuppahVideo";
import { buildWeddingInquiryUrl } from "@/lib/whatsapp";
import { Heart, Music, BookOpen, Clock, MapPin, GraduationCap } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "עריכת חופות | הרב רועי אמגר",
  description:
    "הרב רועי אמגר, רב נתניה — עורך חופות לדתיים, מסורתיים וחילונים. לא רק טקס — רגע של חיבור, קדושה, שמחה ואהבה. לתיאום: ישירות בוואטסאפ.",
};

export const revalidate = 3600;

const qualities = [
  { icon: Heart, label: "חיבור אמיתי", desc: "לא רק טקס — רגע של קדושה, שמחה ואהבה" },
  { icon: BookOpen, label: "הכנה מעמיקה", desc: "פגישת הכנה לפני החופה" },
  { icon: Music, label: "אווירה מרגשת", desc: "טקס מרגש וסוחף" },
  { icon: Clock, label: "מותאם אישית", desc: "מתאים לדתיים, מסורתיים וחילונים" },
  { icon: MapPin, label: "כיסוי ארצי", desc: "מגיע לכל מקום בארץ" },
  { icon: GraduationCap, label: "הדרכת חתנים", desc: "מדריך חתנים מוסמך" },
];

// המלצה פומבית מאתר "מתחתנים למען מתחתנים", בנוסח המקורי (שירות: 10/12/2026)
const featuredReview = {
  quote:
    "כבר שסגרתי את התאריך ידעתי שרועי הוא זה שיקדש את בעלי ואותי בחופה, חייבת לציין שלאורך כל התהליך רועי הקשיב, הקדיש זמן לשבת על הפרטים של החופה שרצינו, גם במהלך החופה כל מה שביקשנו היה, הוא גם הגיע עם הצעות לפי מה שהספיק להכיר אותנו וחשב שיכול להתאים, ליווה אותנו בתהליך מול צהר הקשיב וכיבד כל בקשה שלנו ממליצה בחום !",
  name: "אופל",
  date: "דצמבר 2026",
  url: "https://www.mit4mit.co.il/reviews/6b1ea7d7eeee0dfa2189cc0d",
};

export default async function HupotPage() {
  const [gallery, testimonials] = await Promise.all([
    client.fetch(queries.allWeddingGallery).catch(() => []),
    client.fetch(queries.allWeddingTestimonials).catch(() => []),
  ]);

  const weddingWhatsapp = buildWeddingInquiryUrl();

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section
        className="py-16 md:py-24"
        style={{
          background:
            "linear-gradient(135deg, var(--color-navy) 0%, #1a3050 100%)",
        }}
      >
        <div className="container text-center">
          <div
            className="inline-block text-xs font-semibold mb-4 tracking-wider"
            style={{ color: "var(--color-ochre)" }}
          >
            ◆ עריכת חופות — הרב רועי אמגר
          </div>
          <h1
            className="text-3xl md:text-5xl font-bold mb-4 leading-tight"
            style={{
              fontFamily: "'Frank Ruhl Libre', var(--font-frank), serif",
              color: "var(--color-bg-paper)",
            }}
          >
            חופה מרגשת מותאמת אישית ובאווירה נעימה וצעירה
          </h1>
          <p className="text-white/80 text-lg md:text-xl max-w-2xl mx-auto mb-8 leading-relaxed">
            הרב רועי אמגר מלווה זוגות מרישום הנישואים, עד החופה במאור פנים, בשמחה ובקדושה.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <a
              href={weddingWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg px-6 py-3 font-semibold inline-flex items-center gap-2"
              style={{ background: "#25D366", color: "white" }}
            >
              לתיאום בוואטסאפ
            </a>
            {gallery.length > 0 && (
              <a
                href="#gallery"
                className="rounded-lg px-6 py-3 font-semibold border"
                style={{
                  borderColor: "var(--color-ochre)",
                  color: "var(--color-ochre)",
                }}
              >
                לתמונות ↓
              </a>
            )}
          </div>
        </div>
      </section>

      {/* סרטון והמלצה אחרונה */}
      <section className="container">
        <div className="mx-auto grid py-12 md:py-16 max-w-4xl items-center gap-10 md:grid-cols-2">
          <ChuppahVideo />
          <figure>
            <h2
              className="mb-5 text-2xl font-bold md:text-3xl"
              style={{ color: "var(--color-navy)" }}
            >
              מתכננים את החופה ביחד
            </h2>
            <blockquote
              cite={featuredReview.url}
              className="border-r-4 pr-5 text-lg leading-relaxed text-gray-800"
              style={{ borderColor: "var(--color-ochre)" }}
            >
              &quot;{featuredReview.quote}&quot;
            </blockquote>
            <figcaption className="mt-4 pr-6">
              <div className="font-bold" style={{ color: "var(--color-navy)" }}>
                {featuredReview.name}, {featuredReview.date}
              </div>
              <a
                href={featuredReview.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-gray-600 underline"
              >
                מתוך האתר מתחתנים למען מתחתנים
              </a>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* למה לבחור */}
      <section className="container py-12 md:py-16">
        <h2
          className="text-2xl md:text-3xl font-bold text-center mb-8"
          style={{ color: "var(--color-navy)" }}
        >
          למה לבחור ברב רועי?
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {qualities.map((q) => {
            const Icon = q.icon;
            return (
              <div key={q.label} className="card p-4 text-center">
                <Icon
                  size={32}
                  className="mx-auto mb-3"
                  style={{ color: "var(--color-ochre)" }}
                />
                <div className="font-bold mb-1" style={{ color: "var(--color-navy)" }}>
                  {q.label}
                </div>
                <div className="text-xs text-gray-600">{q.desc}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* גלריה */}
      {gallery.length > 0 && (
        <section id="gallery" className="container py-12 md:py-16 scroll-mt-20">
          <h2
            className="text-2xl md:text-3xl font-bold text-center mb-8"
            style={{ color: "var(--color-navy)" }}
          >
            רגעים מחופות בעבר
          </h2>
          <GalleryGrid images={gallery} />
        </section>
      )}

      {/* המלצות */}
      {testimonials.length > 0 && (
        <section
          className="py-12 md:py-16"
          style={{ background: "var(--color-cream, #faf6ed)" }}
        >
          <div className="container">
            <h2
              className="text-2xl md:text-3xl font-bold text-center mb-8"
              style={{ color: "var(--color-navy)" }}
            >
              המלצות מחופות שערכתי
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto">
              {testimonials.map(
                (t: {
                  _id: string;
                  quote: string;
                  name: string;
                  role?: string;
                  photo?: { asset: { _ref: string } };
                }) => (
                  <TestimonialCard key={t._id} {...t} />
                )
              )}
            </div>
          </div>
        </section>
      )}

      {/* CTA סופי */}
      <section
        className="py-16"
        style={{
          background:
            "linear-gradient(135deg, var(--color-navy) 0%, #1a3050 100%)",
        }}
      >
        <div className="container text-center">
          <h2
            className="text-2xl md:text-3xl font-bold mb-4"
            style={{
              fontFamily: "'Frank Ruhl Libre', var(--font-frank), serif",
              color: "var(--color-bg-paper)",
            }}
          >
            רוצים שאערוך לכם את החופה?
          </h2>
          <p className="text-white/80 mb-6">
            שלחו הודעה ואשמח לתאם פגישת היכרות
          </p>
          <a
            href={weddingWhatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded-lg px-8 py-3.5 font-semibold text-lg"
            style={{ background: "#25D366", color: "white" }}
          >
            לתיאום עריכת חופה ←
          </a>
        </div>
      </section>
    </div>
  );
}
