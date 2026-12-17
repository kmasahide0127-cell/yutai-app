import type { Metadata } from "next";
import { existsSync } from "node:fs";
import nodePath from "node:path";
import { siteConfig } from "@/config/site";
import { ogKeyFromPath } from "@/lib/og-key";

/**
 * OGP画像のURL。ビルド前に scripts/generate-og.mts が public/og/<キー>.png を作る。
 * そのページの画像が無ければ default.png にフォールバックする(一部の銘柄だけ生成した場合など)。
 */
export function ogImageFor(pagePath: string): { url: string; width: number; height: number; alt: string } {
  const key = ogKeyFromPath(pagePath);
  const file = existsSync(nodePath.join(process.cwd(), "public", "og", `${key}.png`)) ? key : "default";
  return { url: `${siteConfig.url}/og/${file}.png`, width: 1200, height: 630, alt: siteConfig.name };
}

/**
 * 静的ページ用の metadata を組み立てる。
 *
 * - title はルートレイアウトの template("%s | 優待マッチ")が付くため、ここではサイト名を付けない
 *   (以前は各ページでも付けていて「〜 | 優待マッチ | 優待マッチ」と二重になっていた)。
 * - openGraph は親から浅くマージされるだけなので、url を各ページ自身の URL にしないと
 *   トップの og:url がそのまま継承される。siteName 等もここで毎回指定する。
 */
export function buildPageMetadata({
  title,
  description,
  path,
  noindex = false,
}: {
  title: string;
  description: string;
  /** 先頭スラッシュ付きのパス(例: "/about") */
  path: string;
  noindex?: boolean;
}): Metadata {
  const url = `${siteConfig.url}${path}`;
  const fullTitle = `${title} | ${siteConfig.name}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "website",
      locale: "ja_JP",
      siteName: siteConfig.name,
      title: fullTitle,
      description,
      url,
      images: [ogImageFor(path)],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [ogImageFor(path).url] },
  };
}
