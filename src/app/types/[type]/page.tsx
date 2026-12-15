import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingView } from "@/components/landing/LandingView";
import { buildTypePages } from "@/lib/landing-data";
import { buildPageMetadata } from "@/lib/seo";

// 掲載データからビルド時に生成する静的ページ。パラメータ以外は404
export const dynamicParams = false;

const pages = () => buildTypePages();

export function generateStaticParams() {
  return pages().map((p) => ({ type: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }): Promise<Metadata> {
  const { type } = await params;
  const page = pages().find((p) => p.slug === type);
  if (!page) return {};
  return buildPageMetadata({ title: page.title, description: page.description, path: page.path, noindex: page.hasUnsourced });
}

export default async function Page({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const all = pages();
  const page = all.find((p) => p.slug === type);
  if (!page) notFound();
  return <LandingView page={page} siblings={all.map((p) => ({ href: p.path, label: p.h1.replace(/の株主優待$/, "").replace(/株主優待$/, "") }))} siblingsTitle="ほかの優待の種類" />;
}
