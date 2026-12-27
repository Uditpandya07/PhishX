import '../../site/css/site.css';
import '../../site/css/pages.css';
import Shell from '../../site/parts/Shell';
import { SITE_URL } from '../../site/rooms';

const title = 'PhishX · See who is really behind a link', description = 'Paste a link before you open it. PhishX shows who really owns it, how risky it is and why, with 22 measurements and a model tested on 101,439 links.';
export const metadata = {
  metadataBase: new URL(SITE_URL), title, description,
  keywords: ['phishing', 'link checker', 'URL scanner', 'phishing detection', 'email verification', 'Phyloc', 'CyberPulse', 'cybersecurity'],
  authors: [{ name: 'Udit Pandya' }], alternates: { canonical: '/' },
  openGraph: { title, description, url: '/', siteName: 'PhishX', type: 'website', images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'PhishX. Every link has another side.' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og-image.png'] },
  icons: { icon: '/logo-icon.png', apple: '/logo-icon.png' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 } }
};
export const viewport = { width: 'device-width', initialScale: 1 };

const ABOUT = { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'PhishX', operatingSystem: 'Web', applicationCategory: 'SecurityApplication', url: SITE_URL, offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, description };
/* A password link from an email carries a secret. It leaves the address bar before anything else runs. */
const RESET = `(function(){var t=new URLSearchParams(location.search).get('reset_token');if(t){try{sessionStorage.setItem('phishx_reset',t)}catch(e){}location.replace('/reset-password')}})()`;
/* Old addresses such as /?view=pricing are sent to the new page with the old part still attached. Off with it. */
const TIDY = `(function(){if(!/[?&]view=/.test(location.search))return;var u=new URL(location.href);u.searchParams.delete('view');history.replaceState(null,'',u.pathname+u.search+u.hash)})()`;
/* Visits are counted without cookies until someone allows them, and not at all once someone says no. */
const COUNT = `(function(){if(/[?&]reset_token=/.test(location.search)||/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname))return;var c=null;try{c=localStorage.getItem('phishx_cookie_consent')}catch(e){}if(c==='declined')return;window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('consent','default',{analytics_storage:c==='accepted'?'granted':'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});gtag('js',new Date());gtag('config','${process.env.NEXT_PUBLIC_GA_ID || 'G-2Q3HWFFPCT'}',{send_page_view:true});var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID || 'G-2Q3HWFFPCT'}';document.head.appendChild(s)})()`;

export default function SiteLayout({ children }) {
  return <html lang="en" suppressHydrationWarning><head>
    <link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Atkinson+Hyperlegible+Mono:wght@400;600&display=swap" />
    <script dangerouslySetInnerHTML={{ __html: RESET + ';' + TIDY + ';' + COUNT }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ABOUT) }} />
  </head><body suppressHydrationWarning><Shell>{children}</Shell><noscript><p className="nojs">PhishX needs JavaScript to check links.</p></noscript></body></html>;
}
