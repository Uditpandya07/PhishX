const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://phishx.com").replace(/\/$/, "");

export const metadata = {
  title: "Phyloc — Email Threat Intelligence & Verification | PhishX",
  description:
    "Phyloc by PhishX is a standalone enterprise email threat intelligence platform. Analyze any email address for phishing signals, breach history, disposable domains, DNS/SMTP controls, and real-time trust scoring.",
  keywords: [
    "Phyloc",
    "Phyloc Email Intelligence",
    "Phyloc by PhishX",
    "PhishX Phyloc",
    "email threat intelligence",
    "email phishing scanner",
    "email breach lookup",
    "disposable email detector",
    "DNS SMTP verification",
    "email trust score",
  ],
  authors: [{ name: "PhishX Security Team" }],
  alternates: {
    canonical: `${siteUrl}/phyloc`,
  },
  openGraph: {
    title: "Phyloc — Enterprise Email Threat Intelligence | PhishX",
    description:
      "Analyze any email address for phishing indicators, breach exposure, disposable domains, DNS/SMTP posture, and real-time trust scoring.",
    url: `${siteUrl}/phyloc`,
    siteName: "Phyloc by PhishX",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Phyloc Email Threat Intelligence by PhishX",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Phyloc — Email Threat Intelligence | PhishX",
    description:
      "Enterprise email threat intelligence, breach history, disposable detection, and DNS/SMTP verification.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function PhylocLayout({ children }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Phyloc",
    applicationCategory: "SecurityApplication",
    operatingSystem: "Web",
    url: `${siteUrl}/phyloc`,
    creator: {
      "@type": "Organization",
      name: "PhishX",
      url: siteUrl,
    },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    description:
      "Phyloc by PhishX is an enterprise email threat intelligence engine for syntax, DNS/SMTP, disposable domain, and data-breach risk analysis.",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}
