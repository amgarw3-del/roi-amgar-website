import { client, queries } from "@/sanity/client";
import TestimonialCard from "@/components/lectures/TestimonialCard";
import GalleryGrid from "@/components/lectures/GalleryGrid";
import ChuppahVideo from "@/components/ChuppahVideo";
import ContactLink from "@/components/hupot/ContactLink";
import LeadForm from "@/components/hupot/LeadForm";
// כל הנוסחים של הדף בקובץ אחד, אפשר לערוך בלי לגעת בקוד. priceLine ריק = בלי מחיר
import copy from "@/content/hupot.json";
import { publishedGuides } from "@/lib/guides";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: copy.metaTitle },
  description: copy.metaDescription,
  openGraph: {
    type: "website",
    locale: "he_IL",
    siteName: "הרב רועי אמגר",
    title: copy.metaTitle,
    description: copy.metaDescription,
    url: "/hupot",
    images: [{ url: "/images/hupot-og.jpg", width: 1200, height: 630, alt: "הרב רועי אמגר עורך חופה" }],
  },
};

export const revalidate = 3600;

const PHONE_DISPLAY = "050-4305525";
const WA_GREEN = "#128C4B";

const serviceLd = {
  "@type": "Service",
  name: "עריכת חופות",
  alternateName: ["רב לחתונה", "רב לחופה", "רב מחתן"],
  serviceType: "עריכת חופה וקידושין",
  url: "https://www.haravroiamgar.com/hupot",
  description: copy.metaDescription,
  areaServed: "ישראל",
  provider: {
    "@type": "Person",
    "@id": "https://www.haravroiamgar.com/#rabbi",
    name: "הרב רועי אמגר",
    jobTitle: "רב עורך חופות",
    telephone: "+972504305525",
    url: "https://www.haravroiamgar.com",
    sameAs: ["https://www.mit4mit.co.il/biz/104567", "https://www.facebook.com/haravroiamgar", "https://www.instagram.com/harav_roi_amgar/"],
  },
};

// השאלות זהות למה שמוצג בדף
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    serviceLd,
    {
      "@type": "FAQPage",
      mainEntity: copy.faq.map((f) => ({
        "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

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

  // הטופס מוצג רק כשהגיליון מחובר, כדי שלא תיכנס פנייה שאיש לא רואה
  const formReady = Boolean(process.env.LEADS_WEBHOOK_URL && process.env.LEADS_SECRET);

  return (
    <div className="min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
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
            ◆ חופה שבונים יחד
          </div>
          <h1
            className="text-3xl md:text-5xl font-bold mb-4 leading-tight"
            style={{
              fontFamily: "'Frank Ruhl Libre', var(--font-frank), serif",
              color: "var(--color-bg-paper)",
            }}
          >
            {copy.h1}
          </h1>
          <p className="text-white/80 text-lg md:text-xl max-w-2xl mx-auto mb-8 leading-relaxed">
            {copy.subtitle}
          </p>
          {copy.priceLine && <p className="mb-8 text-lg font-semibold text-white">{copy.priceLine}</p>}
          <div className="flex flex-wrap gap-3 justify-center">
            <ContactLink channel="whatsapp" className="rounded-lg px-6 py-3 font-semibold" style={{ background: WA_GREEN, color: "white" }}>
              לתיאום בוואטסאפ
            </ContactLink>
            <ContactLink channel="phone" label={`חיוג אל ${PHONE_DISPLAY}`} className="rounded-lg border border-white/60 px-6 py-3 font-semibold" style={{ color: "white" }}>
              <span dir="ltr">{PHONE_DISPLAY}</span>
            </ContactLink>
            {gallery.length > 0 && (
              <a
                href="#gallery"
                className="px-3 py-3 font-semibold underline"
                style={{ color: "white" }}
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

      {/* ההתחייבויות */}
      <section className="container py-10 md:py-14">
        <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-3">
          {copy.commitments.map((c) => (
            <div key={c.title}>
              <h2 className="mb-2 text-xl font-bold" style={{ color: "var(--color-navy)" }}>{c.title}</h2>
              <p>{c.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* איך זה עובד */}
      <section className="py-12 md:py-16" style={{ background: "var(--color-bg-cream)" }}>
        <div className="container mx-auto max-w-2xl">
          <h2 className="mb-6 text-2xl font-bold md:text-3xl" style={{ color: "var(--color-navy)" }}>{copy.stepsTitle}</h2>
          <ol className="space-y-5">
            {copy.steps.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="text-2xl font-bold leading-tight" style={{ color: "var(--color-ochre)" }}>{i + 1}</span>
                <div>
                  <h3 className="font-bold" style={{ color: "var(--color-navy)" }}>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {formReady && (
        <section id="form" className="container scroll-mt-20 py-12 md:py-16">
          <div className="mx-auto max-w-xl">
            <LeadForm
              copy={{
                title: copy.formTitle, text: copy.formText, button: copy.formButton,
                thanksTitle: copy.thanksTitle, thanksText: copy.thanksText, privacy: copy.privacy,
              }}
            />
          </div>
        </section>
      )}

      {/* גלריה */}
      {gallery.length > 0 && (
        <section id="gallery" className="container py-12 md:py-16 scroll-mt-20">
          <h2
            className="text-2xl md:text-3xl font-bold text-center mb-8"
            style={{ color: "var(--color-navy)" }}
          >
            רגעים מחופות בעבר
          </h2>
          <GalleryGrid images={gallery} fallbackAlt="הרב רועי אמגר עורך חופה" />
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

      {/* שאלות נפוצות */}
      <section className="container py-12 md:py-16">
        <div className="mx-auto max-w-2xl">
          <h2 className="mb-6 text-2xl font-bold md:text-3xl" style={{ color: "var(--color-navy)" }}>{copy.faqTitle}</h2>
          <dl className="space-y-6">
            {copy.faq.map((f) => (
              <div key={f.q}>
                <dt className="font-bold" style={{ color: "var(--color-navy)" }}>{f.q}</dt>
                <dd>{f.a}</dd>
              </div>
            ))}
          </dl>
          {publishedGuides.length > 0 && (
            <ul className="mt-8 space-y-2">
              {publishedGuides.map((g) => (
                <li key={g.slug}><Link href={`/hupot/${g.slug}`} className="font-semibold underline">{g.title}</Link></li>
              ))}
            </ul>
          )}
        </div>
      </section>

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
            כתבו לי תאריך ומקום, ונקבע שיחה קצרה
          </p>
          <ContactLink
            channel="whatsapp"
            className="inline-block rounded-lg px-8 py-3.5 font-semibold text-lg"
            style={{ background: WA_GREEN, color: "white" }}
          >
            לתיאום עריכת חופה ←
          </ContactLink>
        </div>
      </section>
    </div>
  );
}
