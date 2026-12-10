import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildPageMetadata } from "@/lib/seo";
import { ARTICLES } from "@/lib/articles";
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
};

export const dynamicParams = false;

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) return {};
  return buildPageMetadata({ title: a.title, description: a.description, path: `/articles/${slug}` });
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
