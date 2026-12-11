import { Section, P, Note } from "@/components/guide/GuideArticle";
import { YUTAI_LIST } from "@/lib/yutai-data";
import { CHANGELOG } from "@/lib/changelog-data";
import {
  benefitKindCounts, abolishedStats, expenseCategoryRows, coverageRatio, verificationStats,
  activeList, annualizedList, pct, median,
} from "@/lib/article-stats";
import { BarChart, DataTable, MethodBox, SourceBox, A, pickExamples, fmtYen, fmtPct } from "./charts";

export function BenefitTypesBody() {
  const d = benefitKindCounts(YUTAI_LIST);
  const sorted = [...d.rows].sort((a, b) => b.count - a.count);
  return (
    <>
      <Section id="overview" title="この記事で調べること">
        <P>
          同じ金額の優待でも、QUOカードのように使い道を選ばないものと、自社の店舗でしか使えないものでは、生活に組み込みやすさが違います。
          優待実施中の{d.n}銘柄について、優待内容の説明文に含まれる語で6つの種類に分け、どの種類が多いかを数えます。
        </P>
      </Section>
      <Section id="figure" title="優待の種類別の銘柄数">
        <BarChart
          title="優待の種類別の銘柄数(キーワードによる概算分類)"
          rows={d.rows.map((r) => ({ label: r.label.length > 12 ? r.label.slice(0, 11) + "…" : r.label, value: r.count, text: `${r.count}銘柄`, sub: `(${fmtPct(pct(r.count, d.n))})` }))}
          caption="1銘柄は最初に当てはまった1種類にだけ数える(複数の種類を併せ持つ銘柄も1つだけ)。"
        />
        <DataTable head={["種類", "銘柄数", "割合"]} rows={d.rows.map((r) => [r.label, r.count, fmtPct(pct(r.count, d.n))])} />
      </Section>
      <Section id="reading" title="数字から読み取れること">
        <P>
          最も多い分類は「{sorted[0].label}」({sorted[0].count}銘柄、{fmtPct(pct(sorted[0].count, d.n))})でした。
          金券・電子マネー型は使い道が広い反面、その金額を超える消費を前提にしないため、日常の出費の一部を埋める形になります。
          自社の食事券・割引型は、そのお店を普段使うほど価値が出ますが、使わなければ価値はゼロです。
          当サイトが出費カテゴリから優待を逆引きするのは、この「使うかどうか」を出発点にするためです。
        </P>
        <Note>分類は説明文に特定の語が含まれるかだけで決めた概算で、内容を人が読んで分けたものではありません。「割引」と「優待券」の両方を持つ銘柄は先に判定される種類に入ります。</Note>
      </Section>
      <Section id="method" title="計算方法と出典">
        <MethodBox>
          <p>優待内容の説明文を、金券→優待券→割引→ポイント→自社商品→乗車券等の順に語で判定し、最初に当てはまった種類に数える。どれにも当てはまらない銘柄は「上記以外」。</p>
        </MethodBox>
        <SourceBox examples={pickExamples(activeList(YUTAI_LIST))} />
      </Section>
    </>
  );
}

export function AbolishedChangesBody() {
  const d = abolishedStats(YUTAI_LIST);
  const kinds = new Map<string, number>();
  for (const e of CHANGELOG) kinds.set(e.kind, (kinds.get(e.kind) ?? 0) + 1);
  const kindRows = [...kinds.entries()].sort((a, b) => b[1] - a[1]);
  const dates = CHANGELOG.map((e) => e.date).sort();
  return (
    <>
      <Section id="overview" title="この記事で調べること">
        <P>
          優待は企業の判断で変更・廃止されます。当サイトの掲載データには、廃止された優待も「いつの権利分で終わったか」を残しています。
          その件数と内訳、更新履歴に記録した変更の種類別の件数を集計します。
          掲載データは当サイトが収録した銘柄に限られ、日本の全上場企業の統計ではありません。
        </P>
      </Section>
      <Section id="figure" title="廃止として記録した銘柄の内訳">
        <BarChart
          title="廃止の種類"
          rows={[
            { label: "優待制度のみ廃止", value: d.yutaiOnly, text: `${d.yutaiOnly}銘柄` },
            { label: "上場廃止", value: d.delisted, text: `${d.delisted}銘柄` },
          ]}
        />
        {d.byYear.length > 0 && (
          <BarChart
            title="最後の権利確定年別の廃止銘柄数"
            rows={d.byYear.map(([y, c]) => ({ label: y === "不明" ? "不明" : `${y}年`, value: c, text: `${c}銘柄` }))}
            caption={d.unknownDate > 0 ? `最後の権利確定月が記録されていない${d.unknownDate}銘柄は「不明」に数えた。` : undefined}
          />
        )}
        <BarChart
          title="更新履歴の種類別の件数"
          rows={kindRows.map(([k, c]) => ({ label: k, value: c, text: `${c}件` }))}
          caption={`更新履歴は${dates[0]}〜${dates[dates.length - 1]}に反映した${CHANGELOG.length}件。「修正」「追加」にはデータの誤りの訂正や銘柄追加を含み、企業側の制度変更ではない。`}
        />
      </Section>
      <Section id="reading" title="数字から読み取れること">
        <P>
          廃止として残している銘柄は{d.n}銘柄({d.yutaiOnly}銘柄は優待制度のみの廃止、{d.delisted}銘柄は上場廃止)です。
          更新履歴の「新設」「変更」「廃止」の件数も上のグラフのとおりです。
          これらの件数は、当サイトが確認して反映した範囲の記録であり、記録を始めた時期や確認の頻度によって増減します。
          したがって「廃止が増えている」「減っている」といった傾向までは、このデータだけでは言えません。
        </P>
        <P>
          確かに言えるのは、優待は確定した制度ではなく、購入後に内容が変わりうるという点です。変更に気づく方法は
          <A href="/guide/changes">優待の変更・廃止はどう起きるか</A>、記録の全文は<A href="/changelog">更新履歴</A>にあります。
        </P>
      </Section>
      <Section id="method" title="計算方法と出典">
        <MethodBox>
          <p>status が「廃止」の銘柄を abolishedKind(優待制度のみ/上場廃止)と lastRecordDate(最後の権利確定月)の年で数える。更新履歴は kind ごとに件数を数える。</p>
        </MethodBox>
        <SourceBox examples={pickExamples(YUTAI_LIST.filter((y) => y.status === "abolished"))} />
      </Section>
    </>
  );
}

const SPEND = 10_000;

export function LivingCostCoverageBody() {
  const rows = expenseCategoryRows(YUTAI_LIST);
  const calc = rows.map((r) => ({ ...r, ratio: coverageRatio(r.medianValue, SPEND) }));
  // 年間価値を算出できる銘柄が10未満のカテゴリは、1〜2銘柄で中央値が大きく動くため最大・最小・中央値の比較から外す
  const valid = calc.filter((r) => r.ratio !== null && r.annualCount >= 10);
  const thin = calc.filter((r) => r.annualCount < 10).map((r) => r.category);
  const ratios = valid.map((r) => r.ratio as number);
  const lo = Math.min(...ratios);
  const hi = Math.max(...ratios);
  const medRatio = median(ratios);
  return (
    <>
      <Section id="overview" title="この記事で調べること">
        <P>
          優待で生活費がどれくらい賄えるのかを、カテゴリごとに概算します。実際の支出額は世帯で違うため、ここでは
          「どのカテゴリも月{SPEND.toLocaleString("ja-JP")}円(年{(SPEND * 12).toLocaleString("ja-JP")}円)使う」という試算用の仮定を置き、
          対応する優待の年間価値の中央値がその何%に当たるかを計算します。支出額は統計の値ではなく、比べやすくするための仮の数字です。
        </P>
      </Section>
      <Section id="figure" title="仮の年間支出に対する優待価値の割合">
        <BarChart
          title={`年間支出${(SPEND * 12).toLocaleString("ja-JP")}円(月${SPEND.toLocaleString("ja-JP")}円)に対する、年間価値の中央値の割合`}
          rows={calc.map((r) => ({ label: r.category.replace(/\(.*\)/, ""), value: r.ratio ?? 0, text: fmtPct(r.ratio), sub: `(${fmtYen(r.medianValue)}、${r.annualCount}銘柄)` }))}
          caption="カッコ内は対応する優待の年間価値の中央値。1銘柄分の価値であり、複数の銘柄を持った場合の合計ではない。"
        />
        <DataTable
          head={["カテゴリ", "年間価値の中央値", "割合", "必要投資額の中央値"]}
          rows={calc.map((r) => [r.category, fmtYen(r.medianValue), fmtPct(r.ratio), r.medianInvestment === null ? "—" : `${Math.round(r.medianInvestment / 10_000).toLocaleString("ja-JP")}万円`])}
        />
      </Section>
      <Section id="reading" title="数字から読み取れること">
        <P>
          銘柄数が十分あるカテゴリ({valid.length}カテゴリ)のうち、割合が最も大きいのは「{[...valid].sort((a, b) => (b.ratio ?? 0) - (a.ratio ?? 0))[0]?.category}」で
          {fmtPct([...valid].sort((a, b) => (b.ratio ?? 0) - (a.ratio ?? 0))[0]?.ratio ?? null)}、最も小さいのは
          「{[...valid].sort((a, b) => (a.ratio ?? 0) - (b.ratio ?? 0))[0]?.category}」で
          {fmtPct([...valid].sort((a, b) => (a.ratio ?? 0) - (b.ratio ?? 0))[0]?.ratio ?? null)}です。
          {thin.length > 0 ? `${thin.join("・")}は年間価値を算出できる銘柄が10未満のため、この比較から外しました(表と図には載せています)。` : ""}
          これらの割合は{fmtPct(lo)}から{fmtPct(hi)}の範囲で、中央値は{fmtPct(medRatio)}でした。
          {hi < 50 ? "最大でも仮の支出の半分に届かず、" : ""}1銘柄分の優待は仮の支出の{hi < 10 ? "1割にも満たない" : "一部にとどまる"}大きさです。優待は支出の一部を補うもので、生活費の大半を置き換えるものではないことが、数字から確かめられます。
        </P>
        <P>
          なお、この割合は優待を使い切った場合の価値で、使わなければ0円です。また必要投資額の中央値(表の右列)に相当する資金を株式で持つことになり、
          株価が下がれば評価額が減る点も、割合の数字には含まれていません。
        </P>
        <Note>支出額の仮定(月{SPEND.toLocaleString("ja-JP")}円)を変えれば割合は反比例して変わります。自分の支出額での試算は、診断(生活から診断)で行えます。</Note>
      </Section>
      <Section id="method" title="計算方法と出典">
        <MethodBox>
          <p>割合(%)= カテゴリに対応する優待の年間価値の中央値 ÷(月{SPEND.toLocaleString("ja-JP")}円 × 12)× 100。対象は年間価値を算出できる銘柄。年間価値の定義は<A href="/method">算出方法</A>。</p>
        </MethodBox>
        <SourceBox examples={pickExamples(annualizedList(YUTAI_LIST))} />
      </Section>
    </>
  );
}

export function VerificationStatusBody() {
  const d = verificationStats(YUTAI_LIST, new Date());
  return (
    <>
      <Section id="overview" title="この記事で調べること">
        <P>
          サイトのデータがどれだけ確かなものかは、利用者にとって大事な情報です。優待実施中の{d.n}銘柄について、
          確認元の内訳、年間価値が試算である銘柄の割合、確認日の古さを公開します。基準は<A href="/guide/verification">「検証済み」と「参考情報」の違い</A>のとおりです。
        </P>
      </Section>
      <Section id="figure" title="確認元の内訳と確認日の古さ">
        <BarChart
          title="確認元の内訳(優待実施中の銘柄)"
          rows={[
            { label: "企業IRで確認", value: d.ir, text: `${d.ir}銘柄`, sub: `(${fmtPct(pct(d.ir, d.n))})` },
            { label: "証券会社の情報で照合", value: d.broker, text: `${d.broker}銘柄`, sub: `(${fmtPct(pct(d.broker, d.n))})` },
            { label: "確認元の記録なし", value: d.unrecorded, text: `${d.unrecorded}銘柄`, sub: `(${fmtPct(pct(d.unrecorded, d.n))})` },
          ]}
        />
        <BarChart
          title="優待内容の確認日からの経過日数"
          rows={d.ageBands.map((b) => ({ label: b.label, value: b.count, text: `${b.count}銘柄`, sub: `(${fmtPct(b.share * 100)})` }))}
          caption="確認日は優待の内容を最後に照合した日。株価の取得日とは別。"
        />
      </Section>
      <Section id="reading" title="数字から読み取れること">
        <P>
          企業IRで確認した銘柄は{d.ir}銘柄({fmtPct(pct(d.ir, d.n))})で、残りは参考情報として表示しています。
          年間価値を算出できる{d.annualized}銘柄のうち{d.estimated}銘柄({fmtPct(pct(d.estimated, d.annualized))})は、公式に金額の記載がない優待を当サイトの換算ルールで試算した値です。
          確認日からの経過日数の中央値は{d.medianAge ?? "—"}日です。
        </P>
        <P>
          確認日が古い銘柄は、その後に変更・廃止されている可能性があります。当サイトは確認日の古い銘柄から順に再確認していますが、すべてを常に最新にできているわけではありません。
          購入や利用の前に、各銘柄ページにある照合元のURLか、企業のIRページで最新の内容を確認してください。
        </P>
      </Section>
      <Section id="method" title="計算方法と出典">
        <MethodBox>
          <p>sourceType(確認元)ごとに優待実施中の銘柄を数える。確認日からの経過日数 = ビルド日 − lastVerified(優待内容を照合した日)。中央値と区間は経過日数から算出。ビルド日が変わると数字も変わる。</p>
        </MethodBox>
        <SourceBox examples={pickExamples(activeList(YUTAI_LIST).filter((y) => y.sourceType === "ir"))} extra={<p>確認の手順と更新頻度は<A href="/about">このサイトについて</A>に記載しています。</p>} />
      </Section>
    </>
  );
}
