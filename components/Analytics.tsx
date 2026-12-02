"use client";

import Script from "next/script";

const COUNTER_ID = process.env.NEXT_PUBLIC_COUNTER_ID;

export default function Analytics() {
  if (!COUNTER_ID) return null;

  return (
    <>
      <Script
        src={`https://mc.webvisor.org/metrika/tag_ww.js?id=${COUNTER_ID}`}
        strategy="afterInteractive"
      />
      <Script id="analytics-init" strategy="afterInteractive">
        {`
          if (window.ym) {
            window.ym(${COUNTER_ID}, 'init', {
              ssr: true,
              webvisor: true,
              clickmap: true,
              ecommerce: 'dataLayer',
              referrer: document.referrer,
              url: location.href,
              accurateTrackBounce: true,
              trackLinks: true
            });
          }
        `}
      </Script>
    </>
  );
}
