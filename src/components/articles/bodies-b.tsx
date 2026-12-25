import { Section, P, Note } from "@/components/guide/GuideArticle";
import { YUTAI_LIST } from "@/lib/yutai-data";
import {
  rightsMonthCounts, deliveryMonthCounts, holdingStats, highYieldTraits, activeList, annualizedList, pct,
} from "@/lib/article-stats";
import { BarChart, DataTable, MethodBox, SourceBox, A, pickExamples, fmtYen, fmtPct } from "./charts";

export function RightsMonthsBody() {
  const d = rightsMonthCounts(YUTAI_LIST);
  const peak = [...d.counts].sort((a, b) => b.count - a.count);
  const empty = d.counts.filter((c) => c.count === 0).map((c) => `${c.month}月`);
  return (
    <>
      <Section id="overview" title="この記事で調べること">
        <P>
          優待は権利確定日(基準日)に株主名簿に載っていることが条件です。権利確定月が特定の月に偏っていると、受け取る時期も偏ります。
          優待実施中の{d.n}銘柄の権利確定月を月別に数えます。年2回の銘柄は2つの月にそれぞれ数えるため、月別の合計は銘柄数より大きくなります。
        </P>
      </Section>
      <Section id="figure" title="権利確定月別の銘柄数">
        <BarChart
          title="権利確定月別の銘柄数"
          rows={d.counts.map((c) => ({ label: `${c.month}月`, value: c.count, text: `${c.count}銘柄`, sub: `(${fmtPct(pct(c.count, d.n))})` }))}
          caption="割合は優待実施中の銘柄数に対する、その月を権利確定月に持つ銘柄の割合。"
        />
      </Section>
      <Section id="reading" title="数字から読み取れること">
        <P>
          最も多いのは{peak[0].month}月({peak[0].count}銘柄)、次いで{peak[1].month}月({peak[1].count}銘柄)です。
          3月か9月のどちらかを権利確定月に持つ銘柄は{d.march9}銘柄で、全体の{fmtPct(pct(d.march9, d.n))}に当たります。
          権利確定月が1つだけの銘柄は{d.onlyOneMonth}銘柄、年2回以上の銘柄は{d.twiceOrMore}銘柄です。
          {empty.length > 0 ? `掲載銘柄に権利確定月が1件もない月は${empty.join("・")}です。` : "どの月にも1銘柄以上あります。"}
        </P>
        <P>
          時期が重なると、同じ月に複数の銘柄を持つことになり、年間の受け取りが偏ります。分散のしかたは
          <A href="/guide/calendar">年間優待カレンダーの組み立て方</A>で説明しています。
        </P>
      </Section>
      <Section id="method" title="計算方法と出典">
        <MethodBox>
          <p>優待実施中の各銘柄の rightsMonths(権利確定月)を月ごとに数え、割合 = その月の銘柄数 ÷ 優待実施中の銘柄数 × 100。権利確定月は企業の開示で確認した月を記録している。</p>
        </MethodBox>
        <SourceBox examples={pickExamples(activeList(YUTAI_LIST))} />
      </Section>
    </>
  );
}

export function DeliveryMonthsBody() {
  const d = deliveryMonthCounts(YUTAI_LIST);
  const rights = rightsMonthCounts(YUTAI_LIST);
  const peak = [...d.counts].sort((a, b) => b.count - a.count)[0];
  return (
    <>
      <Section id="overview" title="この記事で調べること">
        <P>
          権利確定月と、優待が実際に届く月は同じではありません。多くの企業は基準日から2〜3か月後に発送します。
          当サイトは、個別に到着時期を記録した{d.customLag}件の権利確定月はその値、未記録のものは3か月後として、届く月を概算しています。
          この概算で、優待が手元に入る月の分布を数えます。
        </P>
      </Section>
      <Section id="figure" title="届く月(概算)別の件数">
        <BarChart
          title="優待が届く月(概算)別の件数"
          rows={d.counts.map((c) => ({ label: `${c.month}月`, value: c.count, text: `${c.count}件` }))}
          caption="年2回の銘柄は2件として数える。届く月 = 権利確定月 + 到着までの月数(12か月で折り返し)。"
        />
        <DataTable
          head={["月", "権利確定月の件数", "届く月(概算)の件数"]}
          rows={d.counts.map((c, i) => [`${c.month}月`, rights.counts[i].count, c.count])}
        />
      </Section>
      <Section id="reading" title="数字から読み取れること">
        <P>
          届く月が最も多いのは{peak.month}月({peak.count}件)です。権利確定月の分布と並べると、山の位置が数か月ずれていることが分かります。
          権利確定月に株を持っていても、届くのは数か月後なので、「今月買えば今月届く」ということはありません。
          年間の家計に入ってくる時期を考えるときは、権利確定月ではなく届く月で見る必要があります。
        </P>
        <Note>到着月は目安で、実際の発送時期は企業ごと・年ごとに変わります。個別銘柄の到着時期は各社の開示で確認してください。</Note>
      </Section>
      <Section id="method" title="計算方法と出典">
        <MethodBox>
          <p>届く月 = 権利確定月 + receiptLagMonths(未記録は3)。12を超えた分は翌年として1〜12月に折り返す。優待実施中の全銘柄の全権利確定月について数える。</p>
        </MethodBox>
        <SourceBox examples={pickExamples(activeList(YUTAI_LIST).filter((y) => y.receiptLagMonths !== undefined))} />
      </Section>
    </>
  );
}

export function HoldingRequirementsBody() {
  const d = holdingStats(YUTAI_LIST);
  return (
    <>
      <Section id="overview" title="この記事で調べること">
        <P>
          優待には「1年以上継続保有」のように、一定期間持ち続けることを条件にするものがあります。
          年間価値を算出できる{d.n}銘柄のうち、基本の優待そのものに継続保有条件がある銘柄の割合と、条件の有無で優待価値や利回りがどう違うかを数えます。
          (長く持つと増額される優待は、増額条件であって基本の条件ではないため、ここには含めていません。)
        </P>
      </Section>
      <Section id="figure" title="継続保有条件の有無">
        <BarChart
          title="継続保有条件の有無(年間価値を算出できる銘柄)"
          rows={[
            { label: "条件あり", value: d.withReq, text: `${d.withReq}銘柄`, sub: `(${fmtPct(pct(d.withReq, d.n))})` },
            { label: "条件なし", value: d.without, text: `${d.without}銘柄`, sub: `(${fmtPct(pct(d.without, d.n))})` },
          ]}
        />
        <DataTable
          head={["区分", "銘柄数", "年間価値の中央値", "利回りの中央値"]}
          rows={[
            ["継続保有条件あり", d.withReq, fmtYen(d.medianValueWith), fmtPct(d.medianYieldWith, 2)],
            ["条件なし", d.without, fmtYen(d.medianValueWithout), fmtPct(d.medianYieldWithout, 2)],
          ]}
        />
        {d.labels.length > 0 && (
          <BarChart
            title="条件の内訳(掲載データの表記ごと)"
            rows={d.labels.slice(0, 8).map(([label, count]) => ({ label, value: count, text: `${count}銘柄` }))}
          />
        )}
      </Section>
      <Section id="reading" title="数字から読み取れること">
        <P>
          条件がある銘柄は{d.withReq}銘柄で、全体の{fmtPct(pct(d.withReq, d.n))}です。
          条件ありの利回りの中央値は{fmtPct(d.medianYieldWith, 2)}、条件なしは{fmtPct(d.medianYieldWithout, 2)}です。
          条件つきの優待は、条件を満たすまで(たとえば1年以上)受け取れないため、初年度の受け取りは0円になる点が、利回りの数字には表れません。
        </P>
        <P>
          このほか、継続保有の到達時に1回だけ進呈される優待を持つ銘柄が{d.oneTime}銘柄、基準日をまたぐ複数回の名簿記録が条件になる銘柄が{d.multiRecord}銘柄あります。
          条件の数え方は<A href="/guide/record-date">権利付最終日と継続保有条件の仕組み</A>で説明しています。
        </P>
      </Section>
      <Section id="method" title="計算方法と出典">
        <MethodBox>
          <p>holdingRequirement(基本の優待に付く保有期間の表記)の有無で、年間価値を算出できる銘柄を2群に分け、年間価値と利回りの中央値を比較。表記は企業の開示にある期間をそのまま記録。</p>
        </MethodBox>
        <SourceBox examples={pickExamples(annualizedList(YUTAI_LIST).filter((y) => !!y.holdingRequirement))} />
      </Section>
    </>
  );
}

const fmtX = (a: number | null, b: number | null) => (a === null || !b ? "—" : (a / b).toFixed(1));

export function HighYieldTraitsBody() {
  const d = highYieldTraits(YUTAI_LIST);
  return (
    <>
      <Section id="overview" title="この記事で調べること">
        <P>
          利回りの数字は、分子の年間価値と分母の必要投資額で決まります。数字が高いとき、それがどんな条件のもとで成り立っているのかを確かめるため、
          年間価値を算出できる{d.n}銘柄を利回りの高い上位4分の1({d.topCount}銘柄、利回り{fmtPct(d.threshold, 2)}以上)とそれ以外に分け、
          条件の違いを数えます。ここでは特定の銘柄を挙げず、条件の傾向だけを見ます。
        </P>
      </Section>
      <Section id="figure" title="上位4分の1とそれ以外の比較">
        <DataTable
          head={["条件", "上位4分の1での割合", "それ以外での割合"]}
          rows={d.traits.map((t) => [t.label, fmtPct(t.top), fmtPct(t.rest)])}
        />
        <BarChart
          title="上位4分の1に占める割合"
          rows={d.traits.map((t) => ({ label: t.label.slice(0, 14), value: t.top, text: fmtPct(t.top) }))}
        />
      </Section>
      <Section id="reading" title="数字から読み取れること">
        <P>
          利回りの上位は、必要投資額が30万円未満の銘柄が{fmtPct(d.traits[3].top)}を占め、それ以外の群の{fmtPct(d.traits[3].rest)}を{d.traits[3].top > d.traits[3].rest ? "上回ります" : "下回るか同じ水準です"}。
          必要投資額の中央値は上位が{fmtYen(d.topMedianInvestment)}、それ以外が{fmtYen(d.restMedianInvestment)}、年間価値の中央値は上位が{fmtYen(d.topMedianValue)}、それ以外が{fmtYen(d.restMedianValue)}です。
          利回りの差は、年間価値の差(上位がそれ以外の{fmtX(d.topMedianValue, d.restMedianValue)}倍)と、
          必要投資額の差(それ以外が上位の{fmtX(d.restMedianInvestment, d.topMedianInvestment)}倍)の両方から生まれており、
          {(d.restMedianInvestment ?? 0) / (d.topMedianInvestment || 1) > (d.topMedianValue ?? 0) / (d.restMedianValue || 1) ? "必要投資額の差のほうが大きい" : "年間価値の差のほうが大きい"}ことが数字から読み取れます。
        </P>
        <P>
          そのほかの条件は、継続保有条件のある銘柄が上位{fmtPct(d.traits[0].top)}・それ以外{fmtPct(d.traits[0].rest)}、
          年間価値が試算の銘柄が上位{fmtPct(d.traits[1].top)}・それ以外{fmtPct(d.traits[1].rest)}、
          必要株数が500株以上の銘柄が上位{fmtPct(d.traits[2].top)}・それ以外{fmtPct(d.traits[2].rest)}、
          企業IRで確認済みの銘柄が上位{fmtPct(d.traits[4].top)}・それ以外{fmtPct(d.traits[4].rest)}です。
        </P>
        <P>
          高い数字をそのまま受け取らず、年間価値の根拠(公式の金額か試算か)、必要な保有期間、必要な株数を銘柄ページで確かめるための材料として使ってください。
          当サイトは利回りの高い順に銘柄を並べて紹介することはしていません。
        </P>
        <Note>上位4分の1の境界は、全体の利回りの75パーセンタイル(線形補間)です。データ更新で境界の値は変わります。</Note>
      </Section>
      <Section id="method" title="計算方法と出典">
        <MethodBox>
          <p>利回り = 年間価値 ÷ 必要投資額 × 100。75パーセンタイル以上を「上位4分の1」とし、各条件に当てはまる銘柄の割合 = 当てはまる銘柄数 ÷ 群の銘柄数 × 100。</p>
          <p>年間価値の試算の扱いは<A href="/method#annual-value">算出方法</A>を参照。</p>
        </MethodBox>
        <SourceBox examples={pickExamples(annualizedList(YUTAI_LIST))} />
      </Section>
    </>
  );
}
