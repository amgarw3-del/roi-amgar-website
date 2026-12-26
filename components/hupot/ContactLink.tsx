"use client";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { getAttribution, sourceLetter, track } from "@/lib/attribution";
import { buildWeddingInquiryUrl } from "@/lib/whatsapp";

/** קישור וואטסאפ או טלפון שמצרף קוד פנייה ורושם מאיפה הזוג הגיע. עובד כקישור רגיל גם בלי JavaScript. */
export default function ContactLink({ channel, className, style, children, label }: {
  channel: "whatsapp" | "phone"; className?: string; style?: CSSProperties; children: ReactNode; label?: string;
}) {
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    const attribution = getAttribution();
    const code = `${sourceLetter(attribution)}-${1000 + Math.floor(Math.random() * 9000)}`;
    if (channel === "whatsapp") e.currentTarget.href = buildWeddingInquiryUrl(code);
    navigator.sendBeacon?.("/api/click", new Blob([JSON.stringify({ code, channel, attribution })], { type: "application/json" }));
    track(channel === "whatsapp" ? "whatsapp_click" : "phone_click");
  }
  return (
    <a
      href={channel === "whatsapp" ? buildWeddingInquiryUrl() : "tel:+972504305525"}
      {...(channel === "whatsapp" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={onClick} className={className} style={style} aria-label={label}
    >
      {children}
    </a>
  );
}
