"use client";

import Script from "next/script";

const COUNTER_ID = process.env.NEXT_PUBLIC_COUNTER_ID;

export default function Analytics() {
  if (!COUNTER_ID) return null;

  return (
    <Script
      src={`https://mc.webvisor.org/metrika/tag_ww.js?id=${COUNTER_ID}`}
      strategy="afterInteractive"
      onLoad={() => {
        if (typeof window !== "undefined" && (window as any).ym) {
          (window as any).ym(Number(COUNTER_ID), "init", {
            ssr: true,
            webvisor: true,
            clickmap: true,
            ecommerce: "dataLayer",
            referrer: document.referrer,
            url: location.href,
            accurateTrackBounce: true,
            trackLinks: true,
          });
        }
      }}
    />
  );
}
