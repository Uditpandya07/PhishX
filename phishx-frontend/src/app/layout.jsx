import "../index.css";
import Script from "next/script";
import CustomCursor from "../components/CustomCursor";

export const metadata = {
  title: "PhishX | URL & Email Threat Analysis",
  description: "PhishX analyzes suspicious URLs and email addresses using lexical feature extraction, a Random Forest classifier, and threat intelligence checks.",
  keywords: ["cybersecurity", "phishing analysis", "threat detection", "URL scanner", "email verification", "Phyloc", "infosec", "CyberPulse"],
  authors: [{ name: "PhishX Security Team" }],
  openGraph: {
    title: "PhishX | URL & Email Threat Analysis",
    description: "Analyze suspicious URLs and email addresses with lexical feature extraction, ML classification, and threat intelligence.",
    url: "https://phishx.com",
    siteName: "PhishX",
    type: "website",
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'PhishX Threat Intelligence',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PhishX | URL & Email Threat Analysis',
    description: 'Analyze suspicious URLs and email addresses with lexical analysis and ML classification.',
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: 'https://phishx.com',
  },
  icons: {
    icon: '/logo-icon.png',
    apple: '/logo-icon.png',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID || "G-2Q3HWFFPCT";

  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              "name": "PhishX",
              "operatingSystem": "Web",
              "applicationCategory": "SecurityApplication",
              "offers": {
                "@type": "Offer",
                "price": "0",
                "priceCurrency": "USD"
              },
              "description": "URL and email phishing analysis platform using lexical feature extraction, ML classification, and threat intelligence."
            })
          }}
        />
      </head>
      <body className="bg-slate-950 text-white min-h-screen">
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
        <CustomCursor />
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
        {children}
      </body>
    </html>
  );
}
