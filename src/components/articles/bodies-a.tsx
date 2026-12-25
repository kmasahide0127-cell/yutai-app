import { Section, P, Note } from "@/components/guide/GuideArticle";
import { YUTAI_LIST } from "@/lib/yutai-data";
import {
  yieldDistribution, expenseCategoryRows, investmentBands, minSharesDistribution, annualizedList, pct,
} from "@/lib/article-stats";
import { BarChart, DataTable, MethodBox, SourceBox, A, pickExamples, fmtYen, fmtPct, fmtMan } from "./charts";

export function YieldDistributionBody() {
  const d = yieldDistribution(YUTAI_LIST);
  const rows = annualizedList(YUTAI_LIST);
  const top = d.bands[d.bands.length - 1];
  const low = d.bands[0].count + d.bands[1].count;
  return (
    <>
      <Section id="overview" title="この記事で調べること">
        <P>
          優待の「利回り」は、年間に受け取れる優待の価値を、必要な株数を買うための金額で割った数字です。
          サイトの銘柄ページや診断結果には銘柄ごとの利回りが出ますが、1つだけ見ても高いのか低いのか判断しにくいため、
          年間価値を算出できる{d.n}銘柄を並べて、全体の分布を確かめます。
        </P>
      </Section>
      <Section id="figure" title="利回りの区間別の銘柄数">
        <BarChart
          title="優待利回りの区間別の銘柄数"
          rows={d.bands.map((b) => ({ label: b.label, value: b.count, text: `${b.count}銘柄`, sub: `(${fmtPct(b.share * 100)})` }))}
          caption="対象は年間優待価値を算出できる銘柄。区間は下限以上・上限未満。配当は含まない。"
        />
      </Section>
      <Section id="reading" title="数字から読み取れること">
        <P>
          利回りの中央値は{fmtPct(d.median, 2)}で、真ん中の半分の銘柄は{fmtPct(d.q1, 2)}から{fmtPct(d.q3, 2)}の間にあります。
          1%未満の銘柄が合わせて{low}銘柄({fmtPct(pct(low, d.n))})ある一方、5%以上の銘柄は{top.count}銘柄({fmtPct(top.share * 100)})で、
          最大値は{fmtPct(d.max)}です。平均は{fmtPct(d.mean, 2)}で、中央値より{(d.mean ?? 0) > (d.median ?? 0) ? "高く" : "低く"}なっています。
        </P>
        <P>
          平均ではなく中央値を使うのは、極端に高い値が少数あると平均がそれに引っ張られ、典型的な水準を表さなくなるためです。
          高い値の背景にある条件は「<A href="/articles/high-yield-traits">利回りが高く表示される優待に共通する条件</A>」で別に確認しています。
        </P>
        <Note>利回りは「優待の年間価値 ÷ 必要投資額」で、株価の変動・配当・売買コスト・優待を使い切れるかどうかは反映していません。将来の成果を示す数字ではありません。</Note>
      </Section>
      <Section id="method" title="計算方法と出典">
        <MethodBox>
          <p>利回り(%)= 年間優待価値(円)÷ 必要投資額(円)× 100。必要投資額 = 最低株数 × 直近に取得した株価。</p>
          <p>対象: 優待が実施中で年間価値を算出できる{d.n}銘柄(単発のみ・廃止・優待なしを除く)。中央値と四分位は線形補間で算出。</p>
        </MethodBox>
        <SourceBox examples={pickExamples(rows)} />
      </Section>
    </>
  );
}

export function YieldByExpenseBody() {
  const rows = expenseCategoryRows(YUTAI_LIST);
  const ranked = rows.filter((r) => r.medianYield !== null);
  // 年間価値を算出できる銘柄が少ない(10未満)カテゴリは、1〜2銘柄で中央値が大きく動くため最大・最小の比較から外す
  const hi = [...ranked.filter((r) => r.annualCount >= 10)].sort((a, b) => (b.medianYield ?? 0) - (a.medianYield ?? 0));
  const thin = ranked.filter((r) => r.annualCount < 10).map((r) => r.category);
  return (
    <>
      <Section id="overview" title="この記事で調べること">
        <P>
          当サイトは、毎月の出費のカテゴリから優待を逆引きできます。ここでは14の出費カテゴリそれぞれについて、
          対応づけられた優待の数と、年間価値・利回り・必要投資額の中央値を並べます。
          1つの銘柄が複数のカテゴリに当てはまることがあるため、カテゴリごとの銘柄数を足しても全体の銘柄数にはなりません。
        </P>
      </Section>
      <Section id="figure" title="カテゴリ別の優待利回り(中央値)">
        <BarChart
          title="出費カテゴリ別の優待利回りの中央値"
          rows={rows.map((r) => ({ label: r.category.replace(/\(.*\)/, ""), value: r.medianYield ?? 0, text: fmtPct(r.medianYield, 2), sub: `(${r.annualCount}銘柄)` }))}
          caption="カッコ内は年間価値を算出できる銘柄数。銘柄数が少ないカテゴリの中央値は1〜2銘柄で大きく動く。"
        />
        <DataTable
          head={["カテゴリ", "対応する優待", "年間価値の中央値", "利回りの中央値", "必要投資額の中央値"]}
          rows={rows.map((r) => [r.category, `${r.count}銘柄`, fmtYen(r.medianValue), fmtPct(r.medianYield, 2), fmtMan(r.medianInvestment)])}
        />
      </Section>
      <Section id="reading" title="数字から読み取れること">
        <P>
          利回りの中央値が最も高いカテゴリは「{hi[0]?.category}」({fmtPct(hi[0]?.medianYield ?? null, 2)})、最も低いのは
          「{hi[hi.length - 1]?.category}」({fmtPct(hi[hi.length - 1]?.medianYield ?? null, 2)})でした。
          (比較は、年間価値を算出できる銘柄が10以上のカテゴリに限っています。{thin.length > 0 ? `${thin.join("・")}は銘柄数が少ないため、表には載せていますが比較から外しました。` : ""})
          ただし、利回りが高いことと生活に合うことは別です。たとえば年間価値の中央値が小さいカテゴリは、利回りが高くても受け取れる金額自体は小さくなります。
          カテゴリを選ぶときは、利回りと年間価値の両方、そして実際にそのお店やサービスを使う頻度を合わせて確かめる必要があります。
        </P>
        <Note>カテゴリへの対応づけは、銘柄のカテゴリ・生活タグと各出費カテゴリの対応表(当サイトの診断と同じルール)で機械的に行っています。</Note>
      </Section>
      <Section id="method" title="計算方法と出典">
        <MethodBox>
          <p>各カテゴリに対応する優待実施中の銘柄を診断と同じ判定で抽出し、そのうち年間価値を算出できる銘柄について年間価値・利回り・必要投資額の中央値を算出。</p>
        </MethodBox>
        <SourceBox examples={pickExamples(annualizedList(YUTAI_LIST))} />
      </Section>
    </>
  );
}

export function InvestmentBandsBody() {
  const rows = investmentBands(YUTAI_LIST);
  const n = rows.reduce((s, r) => s + r.count, 0);
  const small = rows[0].count + rows[1].count;
  const big = [...rows].reverse().find((r) => r.count >= 10) ?? rows[rows.length - 1];
  return (
    <>
      <Section id="overview" title="この記事で調べること">
        <P>
          優待を受け取るには最低限の株数が必要で、その金額は銘柄によって大きく違います。
          年間価値を算出できる{n}銘柄を必要投資額の価格帯に分けて、どの帯に何銘柄あり、優待価値と利回りがどう違うかを見ます。
        </P>
      </Section>
      <Section id="figure" title="必要投資額の価格帯別の銘柄数">
        <BarChart
          title="必要投資額の価格帯別の銘柄数"
          rows={rows.map((r) => ({ label: r.label, value: r.count, text: `${r.count}銘柄`, sub: `(${fmtPct(r.share * 100)})` }))}
          caption="必要投資額 = 最低株数 × 取得した株価(手数料・税金は含まない)。"
        />
        <DataTable
          head={["価格帯", "銘柄数", "年間価値の中央値", "利回りの中央値"]}
          rows={rows.map((r) => [r.label, r.count, fmtYen(r.medianValue), fmtPct(r.medianYield, 2)])}
        />
      </Section>
      <Section id="reading" title="数字から読み取れること">
        <P>
          30万円未満の帯に入る銘柄は合計{small}銘柄({fmtPct(pct(small, n))})です。
          利回りの中央値は「{rows[0].label}」の{fmtPct(rows[0].medianYield, 2)}に対し、10銘柄以上ある最も高い帯「{big.label}」では{fmtPct(big.medianYield, 2)}です。
          一方、年間価値の中央値は「{rows[0].label}」で{fmtYen(rows[0].medianValue)}、「{big.label}」で{fmtYen(big.medianValue)}です。
          {(big.medianValue ?? 0) >= (rows[0].medianValue ?? 0)
            ? "価値の中央値は帯が上がっても下がっていないため、利回りが下がるのは優待の価値が小さくなるからではなく、分母の必要投資額が大きくなるためです。"
            : "価値の中央値も帯が上がると小さくなっており、利回りの低下は価値の減少と必要投資額の増加の両方によります。"}
        </P>
        <P>
          投資額が大きい帯ほど、株価が下がったときに評価額が減る金額も大きくなります。優待は株価の値動きを打ち消すものではない点に注意してください。
        </P>
      </Section>
      <Section id="method" title="計算方法と出典">
        <MethodBox>
          <p>対象は年間価値を算出できる銘柄。価格帯は下限以上・上限未満。中央値は各帯の銘柄の年間価値・利回りから算出。株価は表示した日付の終値で、最新とは限りません。日付は銘柄ページに表示。</p>
        </MethodBox>
        <SourceBox examples={pickExamples(annualizedList(YUTAI_LIST))} />
      </Section>
    </>
  );
}

export function MinimumSharesBody() {
  const d = minSharesDistribution(YUTAI_LIST);
  return (
    <>
      <Section id="overview" title="この記事で調べること">
        <P>
          優待を受け取るのに必要な最低株数は、多くの銘柄で100株(1単元)ですが、まとまった株数を求める銘柄もあります。
          優待実施中の{d.n}銘柄について、必要株数を区間に分けて数えます。
        </P>
      </Section>
      <Section id="figure" title="必要株数の区間別の銘柄数">
        <BarChart
          title="必要株数の区間別の銘柄数"
          rows={d.bands.map((b) => ({ label: b.label, value: b.count, text: `${b.count}銘柄`, sub: `(${fmtPct(b.share * 100)})` }))}
          caption="対象は優待実施中の銘柄。必要株数は優待を受け取れる最低の株数。"
        />
      </Section>
      <Section id="reading" title="数字から読み取れること">
        <P>
          100株で受け取れる銘柄は{d.bands[0].count}銘柄で、全体の{fmtPct(d.bands[0].share * 100)}です。
          501株以上を必要とする銘柄は合わせて{d.bands[3].count + d.bands[4].count}銘柄({fmtPct((d.bands[3].share + d.bands[4].share) * 100)})あり、
          これらは必要投資額が大きくなりやすいため、価格帯の記事(<A href="/articles/investment-bands">必要投資額の価格帯分布</A>)と合わせて見ると全体像がつかめます。
        </P>
        <Note>株式分割・併合があると必要株数は変わります。当サイトは適時開示で分割・併合を検出した銘柄の株価更新を保留し、必要株数を確認してから反映しています。</Note>
      </Section>
      <Section id="method" title="計算方法と出典">
        <MethodBox>
          <p>優待実施中の全銘柄の最低株数(minShares)を区間ごとに数え、割合 = 区間の銘柄数 ÷ 対象銘柄数 × 100。</p>
        </MethodBox>
        <SourceBox examples={pickExamples(YUTAI_LIST.filter((y) => y.minShares === 100))} />
      </Section>
    </>
  );
}
