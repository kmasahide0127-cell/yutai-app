import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { GuideArticle, Note, P, Section, StockLink } from "@/components/guide/GuideArticle";
import { getGuide } from "@/lib/guides";
import { YUTAI_LIST, hasActiveYutai, isAnnualizedYutai, isVerifiedYutai, type Yutai } from "@/lib/yutai-data";

const guide = getGuide("ex-rights");
export const metadata = buildPageMetadata({ title: guide.title, description: guide.description, path: "/guide/ex-rights" });

function yen(v: number): string {
  return `${v.toLocaleString("ja-JP")}円`;
}
function round1(v: number): number {
  return Math.round(v * 10) / 10;
}
function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[mid - 1] + s[mid]) / 2 : s[mid];
}

type Row = {
  yutai: Yutai;
  /** 株価 = 必要投資額 ÷ 最低株数(株価基準日時点) */
  price: number;
  /** 1回の基準日で受け取る優待価値(最低株数) */
  perRecord: number;
  /** 1株あたりの優待価値 = 1回の優待価値 ÷ 最低株数 */
  perShare: number;
  /** 株価に対する1回分の優待価値の割合(%) */
  ratio: number;
};

function toRow(y: Yutai): Row {
  const price = y.approxInvestment / y.minShares;
  const perRecord = y.annualValue / y.rightsMonths.length;
  const perShare = perRecord / y.minShares;
  return { yutai: y, price, perRecord, perShare, ratio: (perShare / price) * 100 };
}

export default function ExRightsGuide() {
  const active = YUTAI_LIST.filter(hasActiveYutai);
  // 金額の記載がある(試算でない)年換算の優待だけを対象にする。試算値で損得を語ると根拠が弱くなるため
  const exact = active.filter((y) => isAnnualizedYutai(y) && !y.annualValueIsEstimate && y.approxInvestment > 0);
  const ratios = exact.map((y) => toRow(y).ratio);
  const medRatio = round1(median(ratios));
  const over2 = ratios.filter((r) => r >= 2).length;
  const under05 = ratios.filter((r) => r < 0.5).length;

  // 実例: 検証済み・継続保有条件なし・年1回(1回分 = 年間価値が確定する)の銘柄を、株価に対する割合の低い・中央・高い順に1件ずつ。
  // 選び方は機械的で、勧める意図はない
  const pool = exact
    .filter((y) => isVerifiedYutai(y) && !y.holdingRequirement && y.rightsMonths.length === 1)
    .map(toRow)
    .sort((a, b) => a.ratio - b.ratio || a.yutai.code.localeCompare(b.yutai.code));
  const examples = pool.length >= 3 ? [pool[0], pool[Math.floor(pool.length / 2)], pool[pool.length - 1]] : pool;
  const mid = examples[1] ?? examples[0];

  return (
    <GuideArticle slug="ex-rights">
      <Section id="mechanism" title="権利落ち日に株価が下がりやすい理由">
        <P>
          優待や配当を受け取れるのは、基準日の株主名簿に載っている株主です。名簿に載るには権利付最終日までに買う必要があり、
          その翌営業日(<strong className="text-foreground">権利落ち日</strong>)以降に買った株では、その回の優待・配当は受け取れません
          (日付の関係は<Link href="/guide/record-date" className="text-primary underline">権利付最終日・権利落ち日の仕組み</Link>で説明しています)。
        </P>
        <P>
          つまり権利落ち日を境に、同じ株でも「その回の優待・配当が付いている株」から「付いていない株」に変わります。
          配当については、受け取る権利がなくなった分だけ理論上の株価が下がる(配当落ち)と説明されるのが一般的です。
          優待には理論上の調整はありませんが、権利付最終日までは優待を目当てにした買いが入り、権利落ち日に売りが出ることで、株価が下がる傾向があると言われます。
        </P>
        <P>
          ただし株価は業績・市場全体の動き・金利など多くの要因で動くため、権利落ち日の値動きを優待や配当の価値だけで説明することはできません。
          下落幅が優待の価値より大きい年も、小さい年も、上がる年もあります。当サイトは権利落ち日の実際の値動きのデータを持っていないため、本記事では下落の大きさの傾向は示さず、損得を考えるための計算の形だけを説明します。
        </P>
      </Section>

      <Section id="calc" title="損得を並べるときの計算の形">
        <P>権利付最終日をまたいで保有したときの損得は、次の項目を並べると整理できます。</P>
        <div className="rounded-lg border border-border bg-card p-3 text-sm leading-relaxed">
          <p className="font-semibold">損得 = 優待の価値 + 配当(税引後) − 権利落ちなどによる値下がり × 株数 − 売買手数料</p>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>
            <strong className="text-foreground">優待の価値</strong>は、実際に使う予定がある場合の金額です。使わない券や、利用額で価値が変わる割引券は、額面どおりの価値にならないことがあります。
          </li>
          <li>
            <strong className="text-foreground">値下がり</strong>は、売却しない限り確定しない含み損です。長く保有する場合は、権利落ちの値動きよりも、保有期間全体の株価の動きのほうが損得に大きく影響します。
          </li>
          <li>当サイトの掲載データには配当の情報を含めていないため、配当は各企業の公表資料で確認してください。</li>
        </ul>
        <P>
          優待の価値を株価と比べやすくするには、<strong className="text-foreground">1株あたりの優待価値</strong>(1回分の優待価値 ÷ 必要株数)を出し、
          株価に対する割合を見る方法があります。権利落ち日の値下がりがこの金額(1株あたり)を上回ると、優待の価値だけでは値下がり分を埋められない計算になります。
        </P>
      </Section>

      <Section id="examples" title="掲載銘柄で計算すると">
        <P>
          公式資料に金額の記載がある(当サイトの試算でない)年換算の優待{exact.length}銘柄で、1回分の優待価値が株価の何%にあたるかを計算すると、
          中央値は{medRatio}%でした。2%以上の銘柄が{over2}銘柄、0.5%未満の銘柄が{under05}銘柄あります
          (年2回以上の銘柄は、年間優待価値を回数で割った平均で計算しています)。
        </P>
        {examples.length > 0 && (
          <>
            <P>
              検証済み・継続保有条件なし・年1回の銘柄のうち、この割合が最も低い銘柄・中央の銘柄・最も高い銘柄を機械的に選ぶと次のとおりです(株価基準日時点の株価)。
            </P>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">銘柄</th>
                    <th scope="col" className="px-3 py-2 font-medium">株価</th>
                    <th scope="col" className="px-3 py-2 font-medium">1回の優待価値(最低株数)</th>
                    <th scope="col" className="px-3 py-2 font-medium">1株あたり</th>
                    <th scope="col" className="px-3 py-2 font-medium">株価に対する割合</th>
                  </tr>
                </thead>
                <tbody>
                  {examples.map((r) => (
                    <tr key={r.yutai.code} className="border-t border-border">
                      <td className="px-3 py-2">
                        <StockLink code={r.yutai.code} name={r.yutai.name} />
                      </td>
                      <td className="px-3 py-2 tabular-nums whitespace-nowrap">{yen(Math.round(r.price))}</td>
                      <td className="px-3 py-2 tabular-nums">
                        {yen(r.perRecord)}({r.yutai.minShares.toLocaleString("ja-JP")}株)
                      </td>
                      <td className="px-3 py-2 tabular-nums whitespace-nowrap">{yen(round1(r.perShare))}</td>
                      <td className="px-3 py-2 tabular-nums">{round1(r.ratio)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {mid && (
              <Note>
                たとえば<StockLink code={mid.yutai.code} name={mid.yutai.name} />では、1株あたりの優待価値は約{yen(round1(mid.perShare))}です。
                権利落ち日に株価が{yen(round1(mid.perShare))}を超えて下がり、その時点で売却した場合は、値下がり分
                ({mid.yutai.minShares.toLocaleString("ja-JP")}株で{yen(mid.perRecord)}超)が優待の価値({yen(mid.perRecord)})を上回り、優待だけでは埋められない計算です。
                売却せずに保有を続ける場合、この値下がりは含み損のままで、その後の株価の動き次第で変わります。
              </Note>
            )}
          </>
        )}
      </Section>

      <Section id="cautions" title="注意しておきたい点">
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>
            権利付最終日の直前に買い、権利落ち日に売る短期の売買では、値下がり・売買手数料の影響を直接受けます。継続保有条件のある銘柄は、そもそも1回の基準日だけの保有では優待を受け取れません。
          </li>
          <li>
            権利落ちの値動きの影響を避けるために、現物の買いと信用取引の売りを組み合わせる方法(いわゆるつなぎ売り)もありますが、
            貸株料・逆日歩などの費用と信用取引特有のリスクがあり、本記事では扱いません。
          </li>
          <li>
            優待利回りは株価基準日の株価で計算した値で、株価が変わると変わります(<Link href="/method#yield" className="text-primary underline">計算式</Link>)。
          </li>
        </ul>
      </Section>
    </GuideArticle>
  );
}
