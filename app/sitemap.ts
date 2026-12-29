import type { MetadataRoute } from "next";
import { client } from "@/sanity/client";
import { publishedGuides } from "@/lib/guides";

const SITE = "https://www.haravroiamgar.com";
export const revalidate = 86400;

const STATIC_PATHS = [
  "", "/hupot", "/lectures", "/about", "/videos", "/dvar-tora", "/shaal", "/sikkumim",
  "/parasha", "/halacha", "/emuna", "/rega-shel-tora", "/moadim", "/shiurim", "/blog",
];

type Row = { slug: string; at?: string };

const rows = (filter: string) =>
  client.fetch<Row[]>(`*[${filter} && defined(slug.current)]{"slug": slug.current, "at": _updatedAt}`);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // בלי catch: אם Sanity לא זמין, נשארת המפה האחרונה התקינה ולא מפה חלקית
  const [videos, divrei, qna] = await Promise.all([
    rows(`_type == "video" && status == "published" && hidden != true`),
    rows(`_type == "divarTora" && status == "published"`),
    rows(`_type == "qna" && isPublic == true`),
  ]);
  const items = (base: string, list: Row[]) =>
    list.map((r) => ({ url: `${SITE}${base}/${encodeURIComponent(r.slug)}`, lastModified: r.at }));

  return [
    ...STATIC_PATHS.map((p) => ({ url: `${SITE}${p}` })),
    ...publishedGuides.map((g) => ({ url: `${SITE}/hupot/${g.slug}` })),
    ...items("/shiur", videos),
    ...items("/dvar-tora", divrei),
    ...items("/shaal", qna),
  ];
}
