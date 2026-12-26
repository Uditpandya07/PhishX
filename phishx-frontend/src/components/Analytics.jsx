import Script from "next/script";

const gaId = process.env.NEXT_PUBLIC_GA_ID || "G-2Q3HWFFPCT";

/** Google Analytics, for both PhishX and Phyloc. */
export default function Analytics() {
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${gaId}', {
            send_page_view: true
          });
        `}
      </Script>
    </>
  );
}
