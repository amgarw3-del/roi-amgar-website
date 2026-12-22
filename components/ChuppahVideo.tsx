"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";

const VIDEO_SRC = "/videos/hupot.mp4";
const POSTER_SRC = "/images/hupot-poster.jpg";

export default function ChuppahVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  const start = () => {
    setStarted(true);
    videoRef.current?.play().catch(() => setStarted(false));
  };

  return (
    <div
      className="relative mx-auto w-full max-w-[340px] overflow-hidden rounded-2xl shadow-xl"
      style={{ aspectRatio: "9 / 16", background: "var(--color-navy)" }}
    >
      {/* preload="none": הקובץ יורד רק אחרי לחיצה, כדי לא לבזבז תעבורה */}
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        poster={POSTER_SRC}
        preload="none"
        controls={started}
        playsInline
        aria-label="סרטון: הרב רועי אמגר, רב עורך חופות"
        className="h-full w-full object-cover"
      />
      {!started && (
        <button
          type="button"
          onClick={start}
          aria-label="הפעלת הסרטון"
          className="absolute inset-0 flex items-center justify-center"
        >
          <span
            className="flex h-16 w-16 items-center justify-center rounded-full shadow-lg"
            style={{ background: "var(--color-ochre)", color: "white" }}
          >
            <Play size={30} fill="currentColor" aria-hidden />
          </span>
        </button>
      )}
    </div>
  );
}
