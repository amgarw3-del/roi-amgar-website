import type { Metadata } from "next";
import TatzhirForm from "@/components/tatzhir/TatzhirForm";

export const metadata: Metadata = {
  title: { absolute: "תצהיר חבר גרעין משימתי 2027 | סיגלהיות" },
  description: "מילוי וחתימה דיגיטלית על תצהיר חבר גרעין משימתי",
  robots: { index: false, follow: false },
};

export default function TatzhirGarinPage() {
  return (
    <div dir="rtl" className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-xl space-y-6">
        <header className="text-center">
          <p className="text-base text-gray-600">עמותת סיגלהיות · גרעין משימתי 2027</p>
          <h1 className="mt-1 text-3xl font-bold" style={{ color: "var(--color-navy, #06415D)" }}>
            תצהיר חבר גרעין משימתי
          </h1>
        </header>

        <section className="rounded-2xl border-r-4 bg-white p-5 leading-loose shadow" style={{ borderColor: "var(--color-navy, #06415D)" }}>
          <p className="mb-2 font-semibold">נוסח התצהיר:</p>
          <p>
            אני הח&quot;מ, בעל/ת תעודת הזהות שאמלא למטה, מצהיר/ה בזאת כי הנני חבר בגרעין משימתי
            &quot;סיגלהיות&quot; מרכז לזוגיות, חינוך, חסד, ותורה, ע&quot;ר 580752954, בשנת 2027, בישוב נתניה.
          </p>
          <p className="mt-2 font-semibold">זהו שמי זו חתימתי ותוכן תצהירי אמת.</p>
          <a
            href="/forms/tatzhir-garin-2027.png"
            target="_blank"
            rel="noopener"
            className="mt-3 inline-block text-base font-semibold underline"
            style={{ color: "var(--color-navy, #06415D)" }}
          >
            לצפייה בטופס המקורי
          </a>
        </section>

        <TatzhirForm />
      </div>
    </div>
  );
}
