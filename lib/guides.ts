import data from "@/content/madrichim.json";

export type Guide = {
  slug: string; published: boolean; title: string; metaTitle: string; description: string; intro: string;
  sections: { title: string; text?: string[]; list?: string[] }[];
};

// published הופך ל-true רק אחרי שהרב אישר את הנוסח
export const publishedGuides = (data as Guide[]).filter((g) => g.published);
export const findGuide = (slug: string) => publishedGuides.find((g) => g.slug === slug);
