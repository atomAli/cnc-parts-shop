import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Providers from "@/components/Providers";
import FullPageNavigation from "@/components/FullPageNavigation";
import { SITE_URL } from "@/lib/site";

/**
 * فونت به‌صورت محلی سرو می‌شود (نه از next/font/google) تا بیلد روی سروری
 * که به Google دسترسی ندارد (مثلاً دیتاسنتر ایران) شکست نخورد و فونت در
 * زمان اجرا به دامنهٔ خارجی وابسته نباشد.
 */
const vazir = localFont({
  src: "./fonts/Vazirmatn-Variable.woff2",
  variable: "--font-vazir",
  weight: "100 900",
  style: "normal",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "Tahoma", "Arial", "sans-serif"],
});

const siteUrl = SITE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "شیک | شیک خرید کنید — فروشگاه تخصصی قطعات CNC و اتوماسیون صنعتی",
    template: "%s | شیک",
  },
  description:
    "شیک خرید کنید | فروش تخصصی قطعات سی ان سی، موتور سروو، پی ال سی، اچ ام آی و تجهیزات اتوماسیون صنعتی از برندهای معتبر جهانی",
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: siteUrl,
    siteName: "شیک",
    title: "شیک | شیک خرید کنید — فروشگاه تخصصی قطعات CNC و اتوماسیون صنعتی",
    description:
      "شیک خرید کنید | فروش تخصصی قطعات سی ان سی، موتور سروو، پی ال سی، اچ ام آی و تجهیزات اتوماسیون صنعتی",
    images: [{ url: `${siteUrl}/logo.png`, width: 763, height: 327, alt: "شیک" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "شیک | شیک خرید کنید",
    description:
      "شیک خرید کنید | فروش تخصصی قطعات سی ان سی، موتور سروو، پی ال سی، اچ ام آی و تجهیزات اتوماسیون صنعتی",
    images: [`${siteUrl}/logo.png`],
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "etY_5ydFPEGbEBqTBdzBf1pV2vuz0yx2TKQ8MV9lK8Y",
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "شیک",
  alternateName: "Shik",
  url: siteUrl,
  logo: `${siteUrl}/logo.png`,
  slogan: "شیک خرید کنید",
  contactPoint: {
    "@type": "ContactPoint",
    telephone: "+982133724136",
    contactType: "customer service",
    areaServed: "IR",
    availableLanguage: "fa",
  },
  address: {
    "@type": "PostalAddress",
    streetAddress: "خیابان سعدی جنوبی، کوچه ناظم الاطباء شمالی",
    addressLocality: "تهران",
    addressCountry: "IR",
  },
};

// The JSON-LD markup is duplicated inline below so it survives SSR
const organizationLd = JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className={`${vazir.variable} h-full`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: organizationLd }}
        />
      </head>
      <body className="min-h-full flex flex-col font-[var(--font-vazir)] bg-gray-50 text-gray-900">
        <FullPageNavigation />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}