import { Section, P, Note } from "@/components/guide/GuideArticle";
import { CHANGELOG } from "@/lib/changelog-data";
import { A } from "./charts";

// 「優待データを確認して見つけた誤りの記録」。事実は src/lib/changelog-data.ts(/changelog)の記録と、
// 銘柄データの確認元(sourceUrl)だけを使う。記録にない日付・原因・URLは書かない。

type Case = {
  id: string;
  title: string;
  date: string;
  stock: string;
  code?: string;
  wrong: string;
  fix: string;
  /** url がなければ「更新履歴に記録なし」と表示。label は URL の性質(記録そのものか、現在の確認元か) */
  source?: { url: string; label: string };
};

const CASES: Case[] = [
  {
    id: "delisted",
    title: "上場廃止した銘柄を、別の会社のコードで現役として掲載していた",
    date: "2026-11-03",
    stock: "イズミヤ",
    code: "8266",
    wrong: "イズミヤは2014年5月、エイチ・ツー・オー リテイリングとの株式交換により上場廃止しています。それを、井筒屋の証券コードである8260の現役銘柄として掲載していました。",
    fix: "正しいコード8266の上場廃止の記録に移しました。",
  },
  {
    id: "one-time",
    title: "保有年数の節目に1回だけもらえる優待を、毎年の優待として年換算していた",
    date: "2026-11-03",
    stock: "NTT",
    code: "9432",
    wrong: "dポイントは保有2年に到達したときに1,500ポイント、5年に到達したときに3,000ポイントが各1回だけ付与されるもので、毎年ではありません。それを「年間1,500円・利回り8.4%」と表示していました。",
    fix: "年間価値の表示を取りやめ、年換算・利回りの対象から外しました。初回受取見込みも、継続保有条件(3・6・9・12月末の株主名簿に連続して記録されること)を含めた計算に直しました。",
    source: { url: "https://group.ntt/jp/ir/private_investor/benefit/", label: "現在の銘柄データの確認元" },
  },
  {
    id: "split",
    title: "株式分割のあとに、分割前の株価で必要投資額を計算していた",
    date: "2026-11-11",
    stock: "ほくほくフィナンシャルグループ",
    code: "8377",
    wrong: "2026年10月1日の株式分割(1株→10株)のあと、分割後の必要株数に分割前の株価を掛けていたため、必要投資額を21,480,000円と表示していました。",
    fix: "分割後の株価で計算し直し、1,936,500円(2026年11月11日時点の株価)に直しました。必要株数と優待の対象株数が分割後の基準と一致していることは、適時開示で確認しています。",
    source: { url: "https://www2.jpx.co.jp/disc/83770/140120260723598198.pdf", label: "現在の銘柄データの確認元(適時開示)" },
  },
  {
    id: "unconfirmed",
    title: "確認できない優待内容から、47.6%という利回りを表示していた",
    date: "2026-11-03",
    stock: "SANKO MARKETING FOODS(三光マーケティングフーズ)",
    wrong: "「3,000円分の食事優待券」と掲載し、優待利回りを47.6%と表示していました。照合したところ、この優待は確認できませんでした。確認できた100株の優待は20%割引券で、金額に換算できない形式でした。",
    fix: "掲載を停止しました。表示していた47.6%は誤りだったと記録しています。",
  },
  {
    id: "condition",
    title: "優待を受け取る条件から「300株以上」が抜けていた",
    date: "2026-11-11",
    stock: "商船三井",
    code: "9104",
    wrong: "カタログギフトの条件として2年以上の継続保有だけを書き、「300株以上」が抜けていました。",
    fix: "適時開示(2026年11月9日)と照合し、2年以上の継続保有に加えて300株以上が必要であることを追記しました。2027年1月1日の株式分割のあとも、条件は300株以上のままです。",
    source: { url: "https://www2.jpx.co.jp/disc/91040/140120261104564861.pdf", label: "現在の銘柄データの確認元(適時開示)" },
  },
  {
    id: "holding",
    title: "1年以上の保有でももらえる優待を「3年以上」に限っていた",
    date: "2026-11-11",
    stock: "東京建物",
    code: "8804",
    wrong: "施設利用割引券を、3年以上保有した株主だけが対象であるかのように書いていました。",
    fix: "適時開示「株主優待制度の新設に関するお知らせ」(2025年8月8日)と照合し、1年以上の保有でも贈呈される点を直しました。継続保有の判定方法(12月末の株主名簿に連続2回以上、3年以上は連続4回以上)も明記しました。",
    source: { url: "https://www2.jpx.co.jp/disc/88040/140120250808537058.pdf", label: "現在の銘柄データの確認元(適時開示)" },
  },
  {
    id: "code",
    title: "同じ名前の別会社の証券コードで掲載していた",
    date: "2026-11-11",
    stock: "ワールド",
    code: "3612",
    wrong: "アパレルのワールドを、別会社であるワールドホールディングスの証券コード2429で掲載していました。",
    fix: "正しいコード3612で掲載し直しました。",
    source: { url: "https://www2.jpx.co.jp/disc/36120/140120251113599911.pdf", label: "現在の銘柄データの確認元(適時開示)" },
  },
];

function fmt(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${y}年${Number(m)}月${Number(d)}日`;
}

export function DataCorrectionsBody() {
  const fixes = CHANGELOG.filter((c) => c.kind === "修正").length;
  const stopped = CHANGELOG.filter((c) => c.kind === "掲載停止").length;
  // 2026-11-11 に「分割前の株価を掛けていた」と記録した銘柄数(ほくほくFGと同じ原因)
  const sameSplit = CHANGELOG.filter((c) => c.date === "2026-11-11" && c.detail.includes("分割前の株価を掛けていた")).length;
  return (
    <>
      <Section id="overview" title="この記事について">
        <P>
          当サイトの銘柄データは、優待内容・必要株数・権利確定月・継続保有条件を企業のIRページ・公式優待ページ・適時開示と照合しています。
          照合のなかで見つけた誤りは、直したうえで<A href="/changelog">更新履歴</A>に記録しています。
          記録のうち「修正」は{fixes}件、確認できずに「掲載停止」にしたものは{stopped}件あります。
        </P>
        <P>
          この記事では、その記録から誤りの型が違う7件を選び、何が間違っていて、どう直したかを書きます。
          日付は当サイトのデータに反映した日です。根拠URLは、更新履歴の記録か現在の銘柄データの確認元のうち、記録に残っているものだけを載せています。
        </P>
      </Section>

      {CASES.map((c, i) => (
        <Section key={c.id} id={c.id} title={`${i + 1}. ${c.title}`}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm leading-relaxed">
            <dt className="text-xs font-medium text-muted-foreground">反映日</dt>
            <dd className="tabular-nums">{fmt(c.date)}</dd>
            <dt className="text-xs font-medium text-muted-foreground">銘柄</dt>
            <dd>{c.code ? <A href={`/stocks/${c.code}`}>{c.stock}({c.code})</A> : c.stock}</dd>
            <dt className="text-xs font-medium text-muted-foreground">誤り</dt>
            <dd className="text-muted-foreground">{c.wrong}</dd>
            <dt className="text-xs font-medium text-muted-foreground">直し方</dt>
            <dd className="text-muted-foreground">{c.fix}</dd>
            <dt className="text-xs font-medium text-muted-foreground">根拠URL</dt>
            <dd className="break-all text-xs text-muted-foreground">
              {c.source ? (
                <>
                  {c.source.label}: <a href={c.source.url} className="text-primary underline" rel="noopener noreferrer">{c.source.url}</a>
                </>
              ) : (
                "更新履歴に記録なし"
              )}
            </dd>
          </dl>
          {c.id === "split" && (
            <P>
              この誤りは1銘柄だけではありませんでした。2026年11月11日の全件更新で、必要投資額と優待利回りを8月時点の株価で計算していたことがわかり、全銘柄の株価を取得し直しています。
              同じ日に「分割前の株価を掛けていた」と記録した銘柄は{sameSplit}銘柄あります。
              あわせて、優待内容の確認日より後に株式分割・併合があった銘柄は、必要株数を開示で確認するまで株価の自動更新を止めるようにしました。
            </P>
          )}
        </Section>
      ))}

      <Section id="patterns" title="記録から見える誤りの型">
        <P>
          7件を並べると、誤りはおおまかに3つに分かれます。
          1つ目は銘柄そのものの取り違えで、上場廃止した会社や同じ名前の別会社のコードで掲載していたもの(1・7)です。
          2つ目は数字の計算の前提の誤りで、1回だけの付与を毎年の優待として年換算したもの(2)、株式分割の前と後の数字を混ぜたもの(3)、確認できない金額から利回りを出したもの(4)です。
          3つ目は条件の書き漏らしや取り違えで、必要株数や保有年数の条件を落としたり狭く書いたりしていたもの(5・6)です。
        </P>
        <P>
          2つ目は利回りや必要投資額が実際と大きく違って見えるため、現在は公式に金額の記載がない優待の年間価値を「試算」と表示し、換算のルールを<A href="/method">算出方法</A>に書いています。
        </P>
      </Section>

      <Section id="report" title="誤りを見つけたら">
        <P>
          照合していても、制度の変更や確認漏れで実際と違っていることがあります。
          各銘柄ページの「この情報の誤りを報告する」から知らせていただければ、公式資料と照合します。照合の手順は<A href="/about">このサイトについて</A>に書いています。
        </P>
        <Note>
          各社の優待制度はその後も変わることがあります。現在の内容は各銘柄ページと企業の公式情報で確認してください。
        </Note>
      </Section>
    </>
  );
}
