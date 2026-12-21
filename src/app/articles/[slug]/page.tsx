import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildPageMetadata } from "@/lib/seo";
import { ARTICLES, DRAFT_ARTICLES, isDraftArticle } from "@/lib/articles";
import { ArticleFrame } from "@/components/articles/ArticleFrame";
import {
  YieldDistributionBody, YieldByExpenseBody, InvestmentBandsBody, MinimumSharesBody,
} from "@/components/articles/bodies-a";
import {
  RightsMonthsBody, DeliveryMonthsBody, HoldingRequirementsBody, HighYieldTraitsBody,
} from "@/components/articles/bodies-b";
import {
  BenefitTypesBody, AbolishedChangesBody, LivingCostCoverageBody, VerificationStatusBody,
} from "@/components/articles/bodies-c";
import { DataCorrectionsBody } from "@/components/articles/bodies-d";
import { ReadingChangesBody, HoldingFirstReceiptBody } from "@/components/articles/bodies-e";

const BODIES: Record<string, () => React.JSX.Element> = {
  "yield-distribution": YieldDistributionBody,
  "yield-by-expense": YieldByExpenseBody,
  "investment-bands": InvestmentBandsBody,
  "minimum-shares": MinimumSharesBody,
  "rights-months": RightsMonthsBody,
  "delivery-months": DeliveryMonthsBody,
  "holding-requirements": HoldingRequirementsBody,
  "high-yield-traits": HighYieldTraitsBody,
  "benefit-types": BenefitTypesBody,
  "abolished-and-changes": AbolishedChangesBody,
  "living-cost-coverage": LivingCostCoverageBody,
  "verification-status": VerificationStatusBody,
  "data-corrections": DataCorrectionsBody,
  "reading-changes": ReadingChangesBody,
  "holding-first-receipt": HoldingFirstReceiptBody,
};

export const dynamicParams = false;

export function generateStaticParams() {
  return [...ARTICLES, ...DRAFT_ARTICLES].map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = [...ARTICLES, ...DRAFT_ARTICLES].find((x) => x.slug === slug);
  if (!a) return {};
  // 下書きは公開前の確認用。検索エンジンに載せない
  return buildPageMetadata({ title: a.title, description: a.description, path: `/articles/${slug}`, noindex: isDraftArticle(slug) });
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const Body = BODIES[slug];
  if (!Body) notFound();
  return (
    <ArticleFrame slug={slug}>
      <Body />
    </ArticleFrame>
  );
}
