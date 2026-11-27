import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { GuideArticle, Note, P, Section, StockLink } from "@/components/guide/GuideArticle";
import { getGuide } from "@/lib/guides";
import { YUTAI_LIST, hasActiveYutai, isAnnualizedYutai, isVerifiedYutai } from "@/lib/yutai-data";
import { buildShareTiers } from "@/lib/stock-guide";
import { getFamilyShareType } from "@/lib/matching";

const guide = getGuide("family");
export const metadata = buildPageMetadata({ title: guide.title, description: guide.description, path: "/guide/family" });

function yen(v: number): string {
  return `${v.toLocaleString("ja-JP")}円`;
}

export default function FamilyGuide() {
  const active = YUTAI_LIST.filter(hasActiveYutai);
  const annualized = active.filter(isAnnualizedYutai);
  const tiers = new Map(annualized.map((y) => [y.code, buildShareTiers(y)]));
  // 説明文に最低株数の区分しか書かれていない(= 記載上は株数を増やしても内容が変わらない)銘柄
  const singleTier = annualized.filter((y) => (tiers.get(y.code)?.length ?? 0) === 1);

  // 実例: 検証済みで、最低株数の2倍の株数の区分が記載されている銘柄。記載を並べて比べられるよう、
  // 最低株数の行に別の株数が混ざっておらず、2倍の行に金額か枚数が書かれているものに限り、コード順に最大2件。
  // 「2倍の株数を1名義」と「最低株数を2名義」を記載どおり並べるための機械的な選択で、勧める意図はない
  const examples = annualized
    .filter((y) => isVerifiedYutai(y))
    .map((y) => {
      const rows = tiers.get(y.code) ?? [];
      return { yutai: y, base: rows.find((r) => r.isBase), double: rows.find((r) => r.shares === y.minShares * 2) };
    })
    .filter(
      (e): e is { yutai: (typeof annualized)[number]; base: NonNullable<typeof e.base>; double: NonNullable<typeof e.double> } =>
        e.base !== undefined &&
        e.double !== undefined &&
        (e.base.content.match(/[0-9][0-9,]*株/g) ?? []).length === 1 &&
        /[0-9][0-9,]*(円|枚)/.test(e.double.content),
    )
    .sort((a, b) => a.yutai.code.localeCompare(b.yutai.code))
    .slice(0, 2);

  const individual = annualized.filter((y) => getFamilyShareType(y) === "individual");
  const shared = annualized.filter((y) => getFamilyShareType(y) === "shared");
  const holding = active.filter((y) => y.holdingRequirement).length;

  return (
    <GuideArticle slug="family">
      <Section id="why" title="名義を分けると何が変わるのか">
        <P>
          株主優待は、基準日の株主名簿に載っている<strong className="text-foreground">株主1人(1つの株主番号)ごと</strong>に贈られます。
          多くの銘柄は「100株以上で○○」のように株数の区分で内容が決まっており、株数を増やしても内容が株数に比例して増えるとは限りません。
          そのため、同じ株数を1人の名義でまとめて持つ場合と、夫婦や家族の名義に分けて持つ場合とで、受け取れる優待の合計が変わることがあります。
        </P>
        <P>
          優待を実施中で年換算できる掲載{annualized.length}銘柄のうち{singleTier.length}銘柄は、優待内容の記載に最低株数の区分しか書かれていません
          (記載上は、それ以上の株数を持っても内容が増えない銘柄です。実際に増えないかは企業の案内で確認が必要です)。
        </P>
        {examples.length > 0 && (
          <Note>
            <p className="font-semibold text-foreground">実例: 優待内容の記載どおりに並べると(株価基準日時点の必要投資額)</p>
            {examples.map(({ yutai, base, double }) => (
              <div key={yutai.code} className="mt-2">
                <p className="font-medium text-foreground">
                  <StockLink code={yutai.code} name={yutai.name} />
                </p>
                <ul className="mt-0.5 list-disc space-y-0.5 pl-4">
                  <li>
                    {double.shares.toLocaleString("ja-JP")}株を1名義: 「{double.content}」(目安 {yen(double.investment)})
                  </li>
                  <li>
                    {base.shares.toLocaleString("ja-JP")}株ずつ2名義: 「{base.content}」を2名義分(目安 合計{yen(base.investment * 2)})
                  </li>
                </ul>
              </div>
            ))}
            <p className="mt-2">
              1名義でまとめたほうが記載上の内容が多い銘柄も、名義を分けたほうが多い銘柄もあります。継続保有条件や、家族がその優待を使えるかによっても変わります。
              説明のための実例で、購入を勧めるものではありません。
            </p>
          </Note>
        )}
      </Section>

      <Section id="types" title="家族の人数分の名義が要る優待、1名義で家族が使える優待">
        <P>
          名義を分ける意味は、優待の性質によっても変わります。当サイトの診断結果では、世帯人数を2人以上にすると、銘柄ごとに次の2つの区分を表示しています(業種からの機械的な分類です)。
        </P>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>
            <strong className="text-foreground">個人消費型</strong>({individual.length}銘柄): 通信・交通・航空・EC・金融など、各自の契約や会員アカウントに紐づく優待。
            家族それぞれが使うには、人数分の名義で受け取る必要がある場合があります。
          </li>
          <li>
            <strong className="text-foreground">世帯共有型</strong>({shared.length}銘柄): 食事券・商品券・自社製品など、1名義で受け取って家族で使える優待。
            名義を分けると受け取る量は増えますが、家族で使い切れるかが前提になります。
          </li>
        </ul>
        <P>
          実際に家族が使えるかどうか(本人以外の利用・同伴者の人数・1回に使える枚数)は優待ごとに決まっており、掲載データには含めていません。届いた案内や企業の優待ページで確認してください。
        </P>
      </Section>

      <Section id="cautions" title="名義を分けるときの注意点">
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>
            <strong className="text-foreground">それぞれの名義の口座と資金で買う</strong>: 家族の名義で持つには、その人名義の証券口座が必要です。
            名義だけを家族にして資金は別の人が出している場合、その株は実際に資金を出した人の財産(いわゆる名義株)とみなされることがあります。
            家族に資金を渡して買ってもらうと、金額によっては贈与にあたり、贈与税(基礎控除は1人あたり年110万円)の対象になることがあります。判断に迷う場合は税務署や税理士に確認してください。
          </li>
          <li>
            <strong className="text-foreground">継続保有条件は名義ごとに判定される</strong>: 掲載銘柄のうち{holding}銘柄は継続保有が条件です。
            名義を分けると、それぞれの名義で決められた回数の名簿記録が必要になります(
            <Link href="/guide/record-date" className="text-primary underline">継続保有条件の仕組み</Link>)。
            一度まとめた株を家族の名義に移したり、売って買い直したりすると、記録が最初からになる場合があります。
          </li>
          <li>
            <strong className="text-foreground">同じ人が複数の口座で持つ場合とは違う</strong>: 1人が複数の証券会社に分けて持っても、企業によっては同一の株主としてまとめて扱われ、優待が増えないことがあります。
            扱いは企業によって異なります。
          </li>
          <li>
            <strong className="text-foreground">NISA口座は1人1口座</strong>: 家族それぞれがNISA口座を持てば、それぞれの非課税枠で買うことができます(
            <Link href="/guide/nisa" className="text-primary underline">NISA口座で優待株を買うときの注意点</Link>)。
          </li>
          <li>
            <strong className="text-foreground">名義人の同意と管理</strong>: 名義を分けた株は、それぞれの名義人の財産です。売買の判断や、優待の受け取り・住所変更などの手続きも名義人ごとに必要になります。
          </li>
        </ul>
      </Section>
    </GuideArticle>
  );
}
