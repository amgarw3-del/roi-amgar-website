import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ContactLink from "@/components/hupot/ContactLink";
import { findGuide, publishedGuides } from "@/lib/guides";

type Props = { params: Promise<{ slug: string }> };

// רק מדריכים שאושרו (published) נבנים. כל כתובת אחרת מחזירה 404
export const dynamicParams = false;
export const generateStaticParams = () => publishedGuides.map((g) => ({ slug: g.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = findGuide((await params).slug);
  if (!g) return {};
  return {
    title: { absolute: g.metaTitle },
    description: g.description,
    openGraph: {
      type: "article", locale: "he_IL", siteName: "הרב רועי אמגר",
      title: g.metaTitle, description: g.description, url: `/hupot/${g.slug}`,
      images: [{ url: "/images/hupot-og.jpg", width: 1200, height: 630, alt: "הרב רועי אמגר עורך חופה" }],
    },
  };
}

export default async function GuidePage({ params }: Props) {
  const g = findGuide((await params).slug);
  if (!g) notFound();
  const others = publishedGuides.filter((o) => o.slug !== g.slug);
  const url = `https://www.haravroiamgar.com/hupot/${g.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.title,
    description: g.description,
    inLanguage: "he",
    mainEntityOfPage: url,
    image: "https://www.haravroiamgar.com/images/hupot-og.jpg",
    author: { "@type": "Person", "@id": "https://www.haravroiamgar.com/#rabbi", name: "הרב רועי אמגר", url: "https://www.haravroiamgar.com/hupot" },
  };

  return (
    <article className="container py-12 md:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-2xl text-lg leading-relaxed">
        <Link href="/hupot" className="text-base underline">הרב רועי אמגר, רב לחתונה</Link>
        <h1 className="mb-5 mt-3 text-3xl font-bold leading-tight md:text-4xl" style={{ color: "var(--color-navy)" }}>{g.title}</h1>
        <p>{g.intro}</p>
        {g.sections.map((s) => (
          <section key={s.title} className="mt-9">
            <h2 className="mb-3 text-2xl font-bold" style={{ color: "var(--color-navy)" }}>{s.title}</h2>
            {s.text?.map((t) => <p key={t} className="mb-3">{t}</p>)}
            {s.list && <ul className="list-disc space-y-2 pr-6">{s.list.map((t) => <li key={t}>{t}</li>)}</ul>}
          </section>
        ))}
        <div className="mt-12 border-t pt-8" style={{ borderColor: "var(--color-line)" }}>
          <p className="mb-4">יש לכם שאלה על החופה שלכם? אפשר לשאול אותי.</p>
          <ContactLink channel="whatsapp" className="inline-block rounded-lg px-6 py-3 font-semibold" style={{ background: "#128C4B", color: "white" }}>
            לשאלה בוואטסאפ
          </ContactLink>
          {others.length > 0 && (
            <ul className="mt-8 space-y-2">
              {others.map((o) => <li key={o.slug}><Link href={`/hupot/${o.slug}`} className="underline">{o.title}</Link></li>)}
            </ul>
          )}
        </div>
      </div>
    </article>
  );
}
