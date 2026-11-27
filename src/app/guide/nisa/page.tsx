import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { GuideArticle, Note, P, Section } from "@/components/guide/GuideArticle";
import { getGuide } from "@/lib/guides";
import { YUTAI_LIST, hasActiveYutai } from "@/lib/yutai-data";
import { MODEL_CASES, runModelCase } from "@/lib/model-cases";

const guide = getGuide("nisa");
export const metadata = buildPageMetadata({ title: guide.title, description: guide.description, path: "/guide/nisa" });

// 制度の数値(記事作成時点の現行NISA)。制度改正があったらここと本文を見直す
const GROWTH_ANNUAL = 2_400_000; // 成長投資枠の年間投資枠
const GROWTH_LIFETIME = 12_000_000; // 非課税保有限度額のうち成長投資枠で使える上限
const TOTAL_LIFETIME = 18_000_000; // 非課税保有限度額(つみたて投資枠と合計)

function yen(v: number): string {
  return `${v.toLocaleString("ja-JP")}円`;
}
function man(v: number): string {
  return `${(v / 10_000).toLocaleString("ja-JP")}万円`;
}

export default function NisaGuide() {
  const active = YUTAI_LIST.filter(hasActiveYutai).filter((y) => y.approxInvestment > 0);
  const bands = [
    { label: "30万円未満", test: (v: number) => v < 300_000 },
    { label: "30万〜100万円未満", test: (v: number) => v >= 300_000 && v < 1_000_000 },
    { label: `100万〜${man(GROWTH_ANNUAL)}以下`, test: (v: number) => v >= 1_000_000 && v <= GROWTH_ANNUAL },
    { label: `${man(GROWTH_ANNUAL)}超`, test: (v: number) => v > GROWTH_ANNUAL },
  ].map((b) => ({ label: b.label, count: active.filter((y) => b.test(y.approxInvestment)).length }));
  const withinAnnual = active.filter((y) => y.approxInvestment <= GROWTH_ANNUAL).length;
  const overAnnual = active.filter((y) => y.approxInvestment > GROWTH_ANNUAL);
  const cases = MODEL_CASES.map((c) => runModelCase(c));
  const holding = active.filter((y) => y.holdingRequirement).length;

  return (
    <GuideArticle slug="nisa">
      <Section id="basics" title="NISAで非課税になるもの・ならないもの">
        <P>
          NISAは、口座内で受け取る配当金と、売却したときの利益が非課税になる制度です。2024年に始まった現行の制度(記事作成時点)では、
          上場株式は<strong className="text-foreground">成長投資枠</strong>(年間{man(GROWTH_ANNUAL)}まで)で買うことができ、
          非課税で保有できる総額は{man(TOTAL_LIFETIME)}(うち成長投資枠は{man(GROWTH_LIFETIME)}まで)です。売却すると、買ったときの金額分の枠が翌年以降に再び使えるようになります。
        </P>
        <P>
          <strong className="text-foreground">株主優待は、NISA口座で持っていても課税口座で持っていても同じように受け取れます。</strong>
          NISAの非課税の対象は配当と売却益で、優待の内容や受け取り方はNISAかどうかで変わりません。
          制度の最新の内容は、金融庁のNISA特設ウェブサイトや証券会社の案内で確認してください。
        </P>
      </Section>

      <Section id="quota" title="掲載銘柄の必要投資額と成長投資枠">
        <P>
          優待を実施中の掲載{active.length}銘柄のうち、最低株数の必要投資額(株価基準日時点)が成長投資枠の年間上限{man(GROWTH_ANNUAL)}以内に収まるのは{withinAnnual}銘柄です。
        </P>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[320px] text-left text-xs">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">必要投資額(最低株数)</th>
                <th scope="col" className="px-3 py-2 font-medium">掲載銘柄数</th>
              </tr>
            </thead>
            <tbody>
              {bands.map((b) => (
                <tr key={b.label} className="border-t border-border">
                  <td className="px-3 py-2">{b.label}</td>
                  <td className="px-3 py-2 tabular-nums">{b.count}銘柄</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {overAnnual.length > 0 && (
          <P>
            年間上限を超える{overAnnual.length}銘柄は、1年分の成長投資枠だけでは最低株数を買えません。足りない分を課税口座で買うと、
            その株はNISAの非課税の対象になりません。
          </P>
        )}
        <P>
          当サイトの<Link href="/model-cases" className="text-primary underline">組み合わせ例</Link>(診断と同じ計算で作った{cases.length}パターン)の必要投資額の合計は、
          {cases.map((c, i) => (
            <span key={c.input.id}>
              {i > 0 && "、"}
              {c.input.label}が{yen(c.totalInvestment)}
            </span>
          ))}
          です。複数の銘柄に分けると、1年で使える枠のどこまでを優待株に充てるかを考えることになります。
        </P>
      </Section>

      <Section id="cautions" title="NISAで優待株を持つときの注意点">
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>
            <strong className="text-foreground">配当を非課税で受け取るには受取方式の設定が必要</strong>: 配当金を証券会社の口座で受け取る「株式数比例配分方式」を選んでいない場合、
            NISA口座の株の配当でも課税されます。優待そのものには関係しませんが、配当とあわせて考えるときは設定を確認してください。
          </li>
          <li>
            <strong className="text-foreground">損失は他の口座の利益と相殺できない</strong>: NISA口座で売却して損失が出ても、課税口座の利益との損益通算や翌年以降への繰越控除はできません。
            権利落ちの値下がり(<Link href="/guide/ex-rights" className="text-primary underline">権利落ちの仕組み</Link>)のあとに売却した場合も同じです。
          </li>
          <li>
            <strong className="text-foreground">短期の売買には枠の制約がある</strong>: 売却した分の枠が再び使えるのは翌年以降のため、同じ年のうちに売買を繰り返すと年間の枠を早く使い切ります。
            NISA口座では信用取引はできません。
          </li>
          <li>
            <strong className="text-foreground">継続保有条件との関係</strong>: 掲載銘柄のうち{holding}銘柄は継続保有が優待の条件です。
            口座を移したり、全株を売って買い直したりすると、株主名簿での連続記録が途切れる場合があります。NISA口座と課税口座の間で株を動かす前に、企業や証券会社の案内で扱いを確認してください。
          </li>
        </ul>
        <Note>
          NISA口座は1人1口座で、口座を開く金融機関は年単位で変更できます。夫婦・家族でそれぞれNISA口座を持つ場合の考え方は
          <Link href="/guide/family" className="text-primary underline">家族で名義を分けて持つ意味と注意点</Link>で説明しています。
        </Note>
      </Section>
    </GuideArticle>
  );
}
