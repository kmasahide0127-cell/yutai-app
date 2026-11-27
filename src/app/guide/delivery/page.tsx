import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { GuideArticle, Note, P, Section, StockLink } from "@/components/guide/GuideArticle";
import { getGuide } from "@/lib/guides";
import { YUTAI_LIST, hasActiveYutai } from "@/lib/yutai-data";
import { buildUsageForms } from "@/lib/stock-guide";

const guide = getGuide("delivery");
export const metadata = buildPageMetadata({ title: guide.title, description: guide.description, path: "/guide/delivery" });

// 説明文に書かれた発送・贈呈の時期(例: 「5月発送」「10月下旬〜11月初旬発送」)。
// 記載がある銘柄だけを実例として引用し、記載のない銘柄の時期は推測しない
const SHIPPING_RE = /[0-9]{1,2}月(?:上旬|中旬|下旬|頃|末)?(?:〜[0-9]{1,2}月(?:上旬|中旬|下旬|初旬|頃|末)?)?(?:発送|お届け|到着)/;

function monthList(months: number[]): string {
  return [...months].sort((a, b) => a - b).map((m) => `${m}月`).join("・");
}

export default function DeliveryGuide() {
  const active = YUTAI_LIST.filter(hasActiveYutai);
  const lagRecorded = active.filter((y) => y.receiptLagMonths !== undefined);
  const shippingNoted = active
    .map((y) => ({ yutai: y, text: y.description.match(SHIPPING_RE)?.[0] }))
    .filter((x): x is { yutai: (typeof active)[number]; text: string } => Boolean(x.text));

  // 受け取り形式ごとの件数(説明文から読み取れた形式。1銘柄が複数の形式に入ることがある)
  const formCount = (name: string) => active.filter((y) => buildUsageForms(y).some((f) => f.form.includes(name))).length;
  const pointCount = formCount("ポイント");
  const catalogCount = formCount("カタログ");
  const electronic = active.filter((y) => /電子|デジタル|オンライン|アプリ/.test(y.description)).length;

  return (
    <GuideArticle slug="delivery">
      <Section id="timeline" title="基準日から届くまでの一般的な流れ">
        <P>
          優待を受け取る株主は基準日の株主名簿で決まります。企業は名簿が確定したあとに対象者を集計し、優待品・優待券を発送したり、ポイントを付与したりします。
          決算期末を基準日とする優待は、定時株主総会の招集通知や決算の報告書と同じ時期に発送されることが多く、
          <strong className="text-foreground">基準日からおおむね2〜3ヶ月後</strong>に届く例が多く見られます。
        </P>
        <P>
          ただし時期は企業と優待の種類によって大きく異なります。基準日から半年以上あとに届く優待や、届いた案内で申し込んでから品物が届く優待もあります。
        </P>
      </Section>

      <Section id="site-data" title="当サイトの目安と、掲載データに記録された時期">
        <P>
          当サイトの銘柄ページの「初回受取見込み」は、発送時期が掲載データに記録されていない銘柄について、
          <strong className="text-foreground">基準日の3ヶ月後</strong>を目安として計算しています(
          <Link href="/method#first-receipt" className="text-primary underline">算出方法</Link>)。
          優待を実施中の掲載{active.length}銘柄のうち、到着までの月数を個別に記録している銘柄は{lagRecorded.length}銘柄だけで、
          残りは目安の3ヶ月で計算しています。実際の時期は、届いた案内や企業の優待ページで確認する必要があります。
        </P>
        {shippingNoted.length > 0 && (
          <>
            <P>優待内容の記載に発送・お届けの時期が書かれている銘柄は{shippingNoted.length}銘柄です。</P>
            <ul className="space-y-1.5">
              {shippingNoted.map(({ yutai, text }) => (
                <li key={yutai.code} className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
                  <StockLink code={yutai.code} name={yutai.name} />
                  <span className="block text-xs text-muted-foreground">
                    権利確定月 {monthList(yutai.rightsMonths)} / 記載: 「{text}」
                    {yutai.receiptLagMonths !== undefined && ` / 掲載データの到着目安: 基準日の${yutai.receiptLagMonths}ヶ月後`}
                  </span>
                </li>
              ))}
            </ul>
            <P>同じ「優待」でも、基準日から数ヶ月で届くものと、半年以上あとに届くものがあることがわかります。</P>
          </>
        )}
      </Section>

      <Section id="forms" title="受け取り方の違いで、届き方も変わる">
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>
            <strong className="text-foreground">郵送の券・品物</strong>: 株主名簿の住所に届きます。
          </li>
          <li>
            <strong className="text-foreground">ポイント</strong>(説明文から読み取れた掲載銘柄: {pointCount}銘柄): 案内に書かれた手順でアカウントを登録・連携してから付与される場合があります。
          </li>
          <li>
            <strong className="text-foreground">カタログ・選択制</strong>(同: {catalogCount}銘柄): 届いた案内で申し込み、その後に品物が届きます。申込期限を過ぎると受け取れないことがあります。
          </li>
          <li>
            <strong className="text-foreground">電子チケット・デジタルギフト</strong>(説明文に「電子」「デジタル」などとある掲載銘柄: {electronic}銘柄):
            郵送の案内に書かれたコードやURLから受け取る形式が一般的です。案内を捨ててしまうと受け取れなくなることがあります。
          </li>
        </ul>
      </Section>

      <Section id="not-arrived" title="届かないときに確認する順番">
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>
            <strong className="text-foreground">基準日に必要株数を持っていたか</strong>: 権利付最終日までに買い付け(約定)していたか、基準日時点で必要株数以上を保有していたかを、証券会社の取引履歴で確認します。
            権利落ち日以降に買った株は、その回の対象になりません(<Link href="/guide/record-date" className="text-primary underline">権利付最終日の仕組み</Link>)。
          </li>
          <li>
            <strong className="text-foreground">継続保有条件を満たしているか</strong>: 条件がある銘柄は、決められた回数の名簿記録がそろうまで対象になりません。途中で全株を売却すると記録が途切れます。
          </li>
          <li>
            <strong className="text-foreground">まだ発送時期になっていないか</strong>: 企業の株主優待ページに発送予定の時期が書かれていることが多いので、そこで確認します。
          </li>
          <li>
            <strong className="text-foreground">登録住所は正しいか</strong>: 株主名簿の住所は、証券会社に届け出ている住所をもとにしています。転居した場合は証券会社で住所変更の手続きが必要です。
          </li>
          <li>
            <strong className="text-foreground">申込制の優待ではないか</strong>: カタログやポイントの登録が必要な優待は、手続きをしないと届きません。
          </li>
          <li>
            <strong className="text-foreground">問い合わせ先</strong>: 上の点を確認しても届かない場合は、企業の株主優待の窓口(IRページに記載)か、
            企業が委託している<strong className="text-foreground">株主名簿管理人</strong>(信託銀行などの証券代行部門。企業の「株式情報」「株主メモ」のページに記載)に問い合わせます。
            保有株数・取引の記録については、口座のある証券会社が窓口です。
          </li>
        </ol>
        <Note>
          届いた案内には、優待の有効期限・利用方法・問い合わせ先が書かれています。当サイトの掲載データには有効期限などの利用条件を含めていないため、案内は使い終わるまで保管しておくと確認に困りません。
        </Note>
      </Section>
    </GuideArticle>
  );
}
