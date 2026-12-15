import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/config/site";
import { DATA_LAST_UPDATED } from "@/lib/yutai-data";
import { serializeJsonLd } from "@/lib/utils";
import { SiteFooter } from "@/components/SiteFooter";
import { GoogleAnalytics } from "@/components/common/GoogleAnalytics";

// 測定IDは公開情報(HTMLに出る)なので秘密ではない。Vercel の環境変数設定が漏れても
// 計測が止まらないよう、未設定時は本番の測定IDにフォールバックする。
const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-TZ0T0ZNTHP";

function formatJapaneseDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  return `${y}年${Number(m)}月${Number(d)}日`;
}

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: "優待マッチ - 生活逆引き型 株主優待マッチング",
    template: "%s | 優待マッチ",
  },
  description: `あなたの毎月の出費から、それを削減できる株主優待を提案。生活逆引き型の優待マッチングアプリ(個人開発・データ取得日${formatJapaneseDate(DATA_LAST_UPDATED)})。`,
  authors: [{ name: "優待マッチ運営" }],
  creator: "優待マッチ運営",
  alternates: {
    canonical: "/",
    types: { "application/atom+xml": "/feed.xml" },
  },
  applicationName: "優待マッチ",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "優待マッチ",
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    siteName: "優待マッチ",
    title: "優待マッチ - 生活逆引き型 株主優待マッチング",
    description: "あなたの毎月の出費から、それを削減できる株主優待を提案。",
    url: siteConfig.url,
    images: [{ url: `${siteConfig.url}/og/default.png`, width: 1200, height: 630, alt: siteConfig.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: "優待マッチ",
    description: "あなたの毎月の出費から、それを削減できる株主優待を提案。",
    images: [`${siteConfig.url}/og/default.png`],
  },
  verification: {
    google: "jgPNNlbtlPcjWgzk15apXH7E7YspulIJawV0VuxF7g0",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F0E8" },
    { media: "(prefers-color-scheme: dark)", color: "#1A1410" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      {/* AdSense のタグはここに置かない。広告を出せるページだけが AdSenseScript を読み込む
          (入力・ナビゲーション目的の画面に広告タグを載せないため) */}
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd([
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: siteConfig.name,
                url: siteConfig.url,
                description: siteConfig.description,
                inLanguage: "ja-JP",
                potentialAction: {
                  "@type": "SearchAction",
                  target: {
                    "@type": "EntryPoint",
                    urlTemplate: `${siteConfig.url}/search?q={search_term_string}`,
                  },
                  "query-input": "required name=search_term_string",
                },
              },
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                name: siteConfig.name,
                url: siteConfig.url,
                description: siteConfig.description,
                contactPoint: {
                  "@type": "ContactPoint",
                  contactType: "customer support",
                  email: "yutaiinfoshare@gmail.com",
                  availableLanguage: "Japanese",
                },
              },
            ]),
          }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:shadow"
        >
          本文へ移動
        </a>
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <SiteFooter />
        {/* 開発中のアクセスで計測を汚さないよう、本番ビルドでのみ読み込む */}
        {process.env.NODE_ENV === "production" && (
          <GoogleAnalytics gaId={GA_MEASUREMENT_ID} />
        )}
      </body>
    </html>
  );
}
