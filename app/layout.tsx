import type { Metadata } from "next";
import { description, jsonLd, previewDeployment, shareImage, siteOrigin, title } from "../lib/site-metadata";
import { profile } from "../lib/portfolio";
import { themeScript } from "../lib/theme-script";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title, description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: siteOrigin, type: "website", images: [shareImage] },
  twitter: { card: "summary_large_image", title, description, images: [shareImage] },
  ...(previewDeployment && { robots: { index: false, follow: false } }),
  icons: { icon: "/favicon.svg" },
};

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  url: siteOrigin,
  jobTitle: profile.roles[0],
  sameAs: [profile.github, profile.linkedin],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head>
    <script dangerouslySetInnerHTML={{ __html: themeScript }} />
    <meta name="theme-color" content="#0d0d0d" media="(prefers-color-scheme: dark)" />
    <meta name="theme-color" content="#f3f0e9" media="(prefers-color-scheme: light)" />
    <link rel="preconnect" href="https://api.fontshare.com" />
    <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="anonymous" />
    <link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=clash-grotesk@1&display=swap" />
    <link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=satoshi@1&display=swap" />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(person) }} />
  </head><body>{children}</body></html>;
}
