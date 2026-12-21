import { Section, P, Note } from "@/components/guide/GuideArticle";
import { CHANGELOG, type ChangelogKind } from "@/lib/changelog-data";
import { YUTAI_LIST, isAnnualizedYutai } from "@/lib/yutai-data";
import { hasHoldingCondition } from "@/lib/stock-list-filters";
import { estimateFirstReceipt } from "@/lib/product-search";
import { A, DataTable } from "./charts";

// 下書き記事2本(DRAFT_ARTICLES)。事実は掲載データ・/changelog の記録・/method の記載だけを使う。
// 件数はビルド時にデータから数える。

const count = (k: ChangelogKind) => CHANGELOG.filter((c) => c.kind === k).length;
const byKind = (k: ChangelogKind) => CHANGELOG.filter((c) => c.kind === k).sort((a, b) => b.date.localeCompare(a.date));

function EntryList({ kind }: { kind: ChangelogKind }) {
  return (
    <ul className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
      {byKind(kind).map((c) => (
        <li key={`${c.date}-${c.code}`}>
          <span className="tabular-nums">{c.date}</span>{" "}
          {c.hasPage && c.code ? <A href={`/stocks/${c.code}`}>{c.name}</A> : c.name}: {c.detail}
        </li>
      ))}
    </ul>
  );
}

/** 新設・変更・廃止された優待の見方(更新履歴のデータを使う) */
export function ReadingChangesBody() {
  const kinds: ChangelogKind[] = ["新設", "変更", "廃止", "上場廃止", "掲載停止", "修正", "追加"];
  const splitChanges = byKind("変更").filter((c) => c.detail.includes("株式分割")).length;
  return (
    <>
      <Section id="overview" title="この記事について">
        <P>
          株主優待は、新しく始まることも、内容が変わることも、なくなることもあります。当サイトはそうした動きを掲載データに反映するたびに
          <A href="/changelog">更新履歴</A>に記録しています。この記事では、その記録を種類ごとに見ながら、優待の新設・変更・廃止の情報を読むときに確かめたい点を整理します。
        </P>
        <DataTable head={["記録の種類", "件数"]} rows={kinds.map((k) => [k, count(k)])} />
        <P>
          このうち「新設」「変更」「廃止」「上場廃止」は企業の側の出来事で、「修正」「掲載停止」「追加」は当サイトの掲載データの直しや追加です。
          更新履歴の日付は当サイトのデータに反映した日で、制度の廃止日や上場廃止日など出来事そのものの日付は、各項目の本文に書いています。
        </P>
      </Section>

      <Section id="new" title="新設: 始まる時期と条件を確かめる">
        <EntryList kind="新設" />
        <P>
          東京海上HDは2026年8月25日の開示で、最初の基準日は2027年3月末と、開示から最初の基準日まで半年以上あります。
          また、記録にある新設はどれも保有期間の条件がついています(花王は半年以上、LINEヤフーは1年以上、東京海上HDは3年以上)。
          新設の知らせを見たときは、最初の基準日と保有期間の条件を合わせて読むと、実際に受け取れる時期がわかります。
        </P>
      </Section>

      <Section id="change" title="変更: 株式分割と株数の区分を確かめる">
        <EntryList kind="変更" />
        <P>
          記録にある変更{byKind("変更").length}件のうち{splitChanges}件は、株式分割に関係するものです。分割のあとは同じ株数でも持ち分が変わるため、
          優待の対象になる株数が書き換えられることがあります。商船三井は2027年1月1日の分割(1株→3株)に合わせて、2027年3月末基準から対象が300株以上になり、
          これは分割前の100株に相当します。株数の条件を見るときは、それが分割の前と後のどちらの株数かを確かめる必要があります。
        </P>
      </Section>

      <Section id="abolish" title="廃止: 最後の権利月と、反映までの時間を確かめる">
        <EntryList kind="廃止" />
        <P>
          廃止の記録には、最後に優待がもらえた権利月を書いているものがあります(あさひは2023年2月権利分、エービーシー・マートは2021年2月権利分が最後)。
          また、エービーシー・マートは2022年1月の決議で、アサヒグループHDは2024年8月の決定で廃止済みでしたが、当サイトが廃止済みとして表示を直したのは2026年11月11日です。
          廃止の決定から掲載データへの反映までに時間がかかった例があることは、当サイトを含む優待情報を読むときに知っておきたい点です。
        </P>
      </Section>

      <Section id="delist" title="上場廃止: 優待そのものがなくなる">
        <EntryList kind="上場廃止" />
        <P>
          上場廃止の記録の理由は、MBO、TOB、吸収合併、株式交換と分かれています。
          SFPホールディングスのように、最後の優待の権利月(2026年2月権利分)が記録されているものもあります。
          イズミヤは2014年に上場廃止していたのに別のコードで現役銘柄として掲載していたため、正しいコードの廃止記録に移しました。
        </P>
      </Section>

      <Section id="summary" title="まとめ">
        <P>
          新設は最初の基準日と保有期間の条件、変更は株式分割と株数の区分、廃止は最後の権利月と決定の日付を確かめると、記録の意味が読み取りやすくなります。
          当サイトの記録の日付は反映した日で、出来事の日付とは違うことがあります。最新の内容は、企業の適時開示と公式の優待ページで確認してください。
        </P>
        <Note>この記事の一覧と件数は、ビルド時に更新履歴のデータから作っています。</Note>
      </Section>
    </>
  );
}

// 例の計算に使う基準の日付(記事の数字が毎回のビルドで変わらないよう固定する)
const EXAMPLE_DATE = new Date(2026, 11, 21);
const ym = (v: { year: number; month: number }) => `${v.year}年${v.month}月`;

/** 継続保有条件で初回受取が遅れる仕組み */
export function HoldingFirstReceiptBody() {
  const annualized = YUTAI_LIST.filter(isAnnualizedYutai);
  const holding = annualized.filter(hasHoldingCondition);
  const dist = new Map<string, number>();
  for (const y of holding) {
    const k = y.requiredConsecutiveRecords ? `${y.requiredConsecutiveRecords}回` : "判定方法の記載なし・未確認";
    dist.set(k, (dist.get(k) ?? 0) + 1);
  }
  const rows = [...dist.entries()].sort((a, b) => (parseInt(a[0]) || 99) - (parseInt(b[0]) || 99));
  const examples = ["3222", "9434", "8766"].flatMap((code) => {
    const y = YUTAI_LIST.find((x) => x.code === code);
    const r = y ? estimateFirstReceipt(y, EXAMPLE_DATE) : null;
    return y && r ? [{ y, r }] : [];
  });
  return (
    <>
      <Section id="overview" title="この記事について">
        <P>
          株主優待には「1年以上継続して保有」のような条件がついているものがあります。条件がある銘柄は、株を買ってから最初に優待を受け取るまでの期間が、
          条件のない銘柄より長くなります。この記事では、その仕組みを当サイトの<A href="/method#first-receipt">初回受取見込みの計算方法</A>に沿って説明します。
        </P>
        <P>
          掲載データで年換算できる優待を実施中の{annualized.length}銘柄のうち、継続保有の条件がある銘柄は{holding.length}銘柄です。
        </P>
      </Section>

      <Section id="record" title="保有期間は「株主名簿への記録の回数」で判定される">
        <P>
          継続保有の条件は、多くの場合、決まった月末の株主名簿に同じ株主番号で何回続けて記録されたかで判定されます。たとえば3月末・9月末に名簿が作られる銘柄で
          「連続3回以上」なら、1年以上の保有にあたります。条件がある銘柄の、必要な連続記録回数の内訳は次のとおりです。
        </P>
        <DataTable head={["必要な連続記録回数", "銘柄数"]} rows={rows.map(([k, n]) => [k, n])} />
      </Section>

      <Section id="steps" title="初回受取見込みの数え方">
        <P>
          当サイトでは、今日買った場合の初回受取見込みを次の順で数えています。まず、名簿の記録月を今日から順に数え、必要な連続記録回数に達するまで積み上げます
          (今月が記録月でも、権利付最終日を過ぎていればその回は数えません)。次に、条件を満たした時点以降で最初に来る優待の基準日を「初回の基準日」とします。
          最後に、初回の基準日に発送までの月数(既定は3か月、銘柄ごとに設定がある場合はその月数)を足します。
        </P>
      </Section>

      <Section id="examples" title="例: 2026年12月21日に買った場合">
        <DataTable
          head={["銘柄", "保有の条件", "数えた名簿の記録", "初回の基準日", "初回受取見込み"]}
          rows={examples.map(({ y, r }) => [
            `${y.name}(${y.code})`,
            y.holdingRequirement ?? "なし",
            r.recordDates.map(ym).join("・"),
            ym(r.qualifyingRightsDate),
            `${ym(r.estimatedReceipt)}頃(${r.monthsAway}か月後)`,
          ])}
        />
        <P>
          条件のない銘柄は記録1回で足りるため、次の基準日がそのまま初回の基準日になります。
          1年以上の条件(連続3回)がある銘柄では、記録が3回たまるまで初回の基準日が先に延び、3年以上の条件(連続7回)では、さらに数年先になります。
          同じ日に買っても、条件の違いだけで初回の受取時期はこれだけ離れます。
        </P>
      </Section>

      <Section id="unknown" title="判定方法がわからない銘柄は計算しない">
        <P>
          保有期間の条件があるのに、名簿の記録回数などの判定方法を確認できていない銘柄は、条件を無視した早すぎる時期を出さないよう、初回受取見込みを計算せず、
          その旨を銘柄ページに表示しています。企業の公式資料に判定方法が書かれていない銘柄は、継続保有の条件を公式の文言どおりに表示しています。
        </P>
        <Note>
          初回受取見込みは概算です。発送の時期は企業によって異なり、制度が変わることもあります。最新の内容は企業の公式資料で確認してください。
        </Note>
      </Section>
    </>
  );
}
