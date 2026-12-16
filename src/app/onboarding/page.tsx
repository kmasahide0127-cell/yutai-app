"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProgressBar } from "@/components/onboarding/ProgressBar";
import { NavigationButtons } from "@/components/onboarding/NavigationButtons";
import { useOnboardingStore } from "@/store/onboarding-store";
import type { VehicleType, PlanYears } from "@/store/onboarding-store";
import {
  EXPENSE_CATEGORIES,
  PREFERENCE_TAGS,
  type ExpenseCategory,
  type PreferenceTag,
} from "@/lib/matching";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import type { Yutai } from "@/lib/yutai-types";
import { yutaiMatchesExpense } from "@/lib/matching";

// 予算の選択ボタン(万円)
const BUDGET_CHOICES = [10, 30, 50, 100, 200] as const;
// 「とりあえず見る」で使うプリセット数と既定の予算(万円)
const QUICK_PRESET_COUNT = 3;
const QUICK_BUDGET_MAN = 30;

const CAR_CATEGORY = "車関連費(ガソリン・駐車場・整備)" as const;

const HOUSEHOLD_OPTIONS: { label: string; value: number }[] = [
  { label: "1人(単身)", value: 1 },
  { label: "2人", value: 2 },
  { label: "3人", value: 3 },
  { label: "4人以上", value: 4 },
];

const INVESTMENT_MAX_MAN_YEN = 100000; // 100,000万円 = 10億円

const VEHICLE_OPTIONS: { label: string; value: "gasoline" | "ev" }[] = [
  { label: "⛽ ガソリン車・ディーゼル車・ハイブリッド", value: "gasoline" },
  { label: "🔌 EV(電気自動車)・PHV", value: "ev" },
];

const PLAN_YEARS_OPTIONS: { label: string; value: 5 | 10 }[] = [
  { label: "5年プラン", value: 5 },
  { label: "10年プラン", value: 10 },
];

// Step 4 でタグ ID → ラベル変換に使う一覧
const ALL_PREFERENCE_TAGS_FLAT = Object.values(PREFERENCE_TAGS).flat();

function buildResultsUrl(
  expenseCategories: string[],
  maxInvestment: number | null,
  householdSize: number,
  vehicleType: VehicleType,
  preferenceTags: PreferenceTag[],
  totalStockBudget: number | null,
  planYears: PlanYears
): string {
  const params = new URLSearchParams();
  if (expenseCategories.length > 0) params.set("expenses", expenseCategories.join(","));
  if (maxInvestment !== null) params.set("maxInvestment", String(maxInvestment));
  if (householdSize > 1) params.set("household", String(householdSize));
  if (vehicleType && expenseCategories.includes(CAR_CATEGORY)) {
    params.set("vehicleType", vehicleType);
  }
  if (preferenceTags.length > 0) params.set("preferenceTags", preferenceTags.join(","));
  if (totalStockBudget !== null && planYears !== null) {
    params.set("totalBudget", String(totalStockBudget));
    params.set("planYears", String(planYears));
  }
  return `/results?${params.toString()}`;
}

function toggle(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

// IMEオンのまま全角数字を打った場合に半角へ変換し、それ以外の文字(ひらがな・記号等)は除去する
function normalizeDigitInput(value: string): string {
  const halfWidth = value.replace(/[０-９]/g, (s) =>
    String.fromCharCode(s.charCodeAt(0) - 0xfee0)
  );
  return halfWidth.replace(/[^0-9]/g, "");
}

function formatInvestmentLabel(amount: number): string {
  if (amount >= 100000000) {
    const oku = amount / 100000000;
    return `${oku % 1 === 0 ? oku : oku.toFixed(1)}億円`;
  }
  const man = amount / 10000;
  return `${man.toLocaleString()}万円`;
}

const HOUSEHOLD_LABELS: Record<number, string> = {
  1: "1人(単身)",
  2: "2人",
  3: "3人",
  4: "4人以上",
};

const VEHICLE_LABELS: Record<string, string> = {
  gasoline: "ガソリン車・HV",
  ev: "EV・PHV",
};

type TypePreset = {
  id: string;
  emoji: string;
  label: string;
  chips: string[];
  expenseCategories: ExpenseCategory[];
  preferenceTags: PreferenceTag[];
};

const TYPE_PRESETS: TypePreset[] = [
  {
    id: "family",
    emoji: "👨‍👩‍👧",
    label: "子育てファミリー型",
    chips: ["子育て", "ファミリー外食", "教育"],
    expenseCategories: ["子育て・教育", "外食・カフェ"],
    preferenceTags: ["family-restaurant"],
  },
  {
    id: "gourmet",
    emoji: "🍽️",
    label: "グルメ・お酒好き型",
    chips: ["外食", "居酒屋", "お酒"],
    expenseCategories: ["外食・カフェ", "自炊・食材"],
    preferenceTags: ["izakaya", "alcohol"],
  },
  {
    id: "otaku",
    emoji: "🎮",
    label: "推し活・インドア型",
    chips: ["ゲーム", "アニメ", "推し活", "動画配信"],
    expenseCategories: ["趣味・ガジェット", "エンタメ(映画・テーマパーク)"],
    preferenceTags: ["games", "anime", "oshi-katsu", "streaming"],
  },
  {
    id: "beauty",
    emoji: "✨",
    label: "美容意識高め型",
    chips: ["スキンケア", "メイク", "コスメ"],
    expenseCategories: ["美容・スキンケア"],
    preferenceTags: ["makeup", "skincare"],
  },
  {
    id: "fashion",
    emoji: "👗",
    label: "ファッション・オシャレ型",
    chips: ["ファッション", "ブランド", "百貨店"],
    expenseCategories: ["衣服・ファッション"],
    preferenceTags: ["casual-wear", "luxury-brand"],
  },
  {
    id: "travel",
    emoji: "✈️",
    label: "おでかけ・旅好き型",
    chips: ["旅行", "温泉", "ホテル"],
    expenseCategories: ["交通・旅行"],
    preferenceTags: ["domestic-flight", "hotel"],
  },
  {
    id: "car",
    emoji: "🚗",
    label: "クルマ・バイク型",
    chips: ["車所有", "ドライブ", "カー用品"],
    expenseCategories: ["車関連費(ガソリン・駐車場・整備)"],
    preferenceTags: [],
  },
  {
    id: "sports",
    emoji: "🏃",
    label: "健康・スポーツ型",
    chips: ["スポーツ", "アウトドア", "健康"],
    expenseCategories: ["健康・スポーツ"],
    preferenceTags: ["gym"],
  },
  {
    id: "savings",
    emoji: "💰",
    label: "節約・家計管理型",
    chips: ["日用品", "節約", "家計管理"],
    expenseCategories: ["日用品・ドラッグストア", "ネットショッピング"],
    preferenceTags: [],
  },
];

function OnboardingContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentStep = Math.max(0, Math.min(4, parseInt(searchParams.get("step") ?? "0", 10)));

  const {
    expenseCategories,
    householdSize,
    maxInvestment,
    vehicleType,
    preferenceTags,
    totalStockBudget,
    planYears,
    setExpenseCategories,
    setHouseholdSize,
    setMaxInvestment,
    setVehicleType,
    setPreferenceTags,
    togglePreferenceTag,
    setTotalStockBudget,
    setPlanYears,
  } = useOnboardingStore();

  // 投資額入力: 万円単位の文字列。store には円単位で保存。
  const [investmentInput, setInvestmentInput] = useState<string>(() =>
    maxInvestment !== null ? String(maxInvestment / 10000) : ""
  );

  // 総投資予算入力(任意・長期プラン用): 万円単位の文字列。store には円単位で保存。
  const [totalBudgetInput, setTotalBudgetInput] = useState<string>(() =>
    totalStockBudget !== null ? String(totalStockBudget / 10000) : ""
  );

  // 上(今年の予算)を直接編集済みかどうか。true の間は下(総額)の変更で上書きしない。
  const [isAnnualManuallyEdited, setIsAnnualManuallyEdited] = useState<boolean>(
    () => maxInvestment !== null
  );

  // ステップ変化時にストアの値と同期(「戻る」で戻ってきた場合など)
  useEffect(() => {
    setInvestmentInput(maxInvestment !== null ? String(maxInvestment / 10000) : "");
    setTotalBudgetInput(totalStockBudget !== null ? String(totalStockBudget / 10000) : "");
    setIsAnnualManuallyEdited(maxInvestment !== null);
  // currentStep が変わったタイミングのみ再同期。タイピング中は不要。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep]);

  const parsedManYen = parseInt(investmentInput, 10);
  const isInvestmentOverLimit =
    investmentInput.length > 0 && !isNaN(parsedManYen) && parsedManYen > INVESTMENT_MAX_MAN_YEN;
  const isInvestmentValid =
    investmentInput.length > 0 &&
    !isNaN(parsedManYen) &&
    parsedManYen > 0 &&
    parsedManYen <= INVESTMENT_MAX_MAN_YEN;

  const handleInvestmentInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // 全角数字は半角に変換、それ以外の文字は除去
    const cleaned = normalizeDigitInput(e.target.value);
    setInvestmentInput(cleaned);
    // 直接編集されたら、以後は下(総額)の変更による自動入力より優先する
    setIsAnnualManuallyEdited(true);
    const parsed = parseInt(cleaned, 10);
    if (cleaned.length > 0 && !isNaN(parsed) && parsed > 0 && parsed <= INVESTMENT_MAX_MAN_YEN) {
      setMaxInvestment(parsed * 10000);
    } else {
      setMaxInvestment(null);
    }
  };

  const parsedTotalBudgetManYen = parseInt(totalBudgetInput, 10);
  const isTotalBudgetValid =
    totalBudgetInput.length > 0 &&
    !isNaN(parsedTotalBudgetManYen) &&
    parsedTotalBudgetManYen > 0 &&
    parsedTotalBudgetManYen <= INVESTMENT_MAX_MAN_YEN;

  const handleTotalBudgetInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // 全角数字は半角に変換、それ以外の文字は除去
    const cleaned = normalizeDigitInput(e.target.value);
    setTotalBudgetInput(cleaned);
    const parsed = parseInt(cleaned, 10);
    if (cleaned.length > 0 && !isNaN(parsed) && parsed > 0 && parsed <= INVESTMENT_MAX_MAN_YEN) {
      setTotalStockBudget(parsed * 10000);
      // 上(今年の予算)が未編集なら、5年で優待カレンダーを完成させる想定の推奨値を自動入力する
      if (!isAnnualManuallyEdited) {
        const recommended = Math.round(parsed / 5);
        setInvestmentInput(String(recommended));
        setMaxInvestment(recommended > 0 ? recommended * 10000 : null);
      }
    } else {
      setTotalStockBudget(null);
      // 上が未編集なら、下の自動入力もクリアする
      if (!isAnnualManuallyEdited) {
        setInvestmentInput("");
        setMaxInvestment(null);
      }
    }
  };

  // 長期プランの年間推奨予算(総額 ÷ プラン年数、1万円単位に丸め)
  const recommendedAnnualManYen =
    isTotalBudgetValid && planYears
      ? Math.max(1, Math.round((parsedTotalBudgetManYen / planYears) * 10) / 10)
      : null;

  const applyRecommendedAnnualBudget = () => {
    if (recommendedAnnualManYen === null) return;
    const rounded = Math.max(1, Math.round(recommendedAnnualManYen));
    setInvestmentInput(String(rounded));
    setIsAnnualManuallyEdited(true);
    setMaxInvestment(rounded * 10000);
  };

  const handleExpenseCategoryChange = (item: string) => {
    const next = toggle(expenseCategories, item);
    setExpenseCategories(next);
    if (item === CAR_CATEGORY && !next.includes(item)) {
      setVehicleType(null);
    }
    // カテゴリを外した時は、そのカテゴリに属するタグも削除
    if (!next.includes(item)) {
      const removedTagIds = PREFERENCE_TAGS[item as ExpenseCategory]?.map((t) => t.id) ?? [];
      if (removedTagIds.length > 0) {
        setPreferenceTags(preferenceTags.filter((t) => !removedTagIds.includes(t)));
      }
    }
  };

  // 現在の該当銘柄数 = 年換算できる優待のうち、選択中の出費カテゴリのいずれかに対応し、予算内のもの
  // (出費カテゴリ未選択なら全銘柄)
  // 銘柄データ(約200KB)は初期表示に不要なので、表示後に動的に読み込む
  const [annualizedList, setAnnualizedList] = useState<Yutai[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    import("@/lib/yutai-data").then((m) => {
      if (!cancelled) setAnnualizedList(m.YUTAI_LIST.filter(m.isAnnualizedYutai));
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const matchedCount = annualizedList
    ? annualizedList.filter(
        (y) =>
          (expenseCategories.length === 0 || expenseCategories.some((e) => yutaiMatchesExpense(y, e as ExpenseCategory))) &&
          (!maxInvestment || y.approxInvestment <= maxInvestment)
      ).length
    : null;

  const resultsHref =
    currentStep === 4
      ? buildResultsUrl(
          expenseCategories,
          maxInvestment,
          householdSize,
          vehicleType,
          preferenceTags,
          totalStockBudget,
          planYears
        )
      : undefined;

  const hasCarCategory = expenseCategories.includes(CAR_CATEGORY);

  // タグが存在する選択済みカテゴリのみ抽出(表示順を保持)
  const categoriesWithTags = expenseCategories.filter(
    (cat) => (PREFERENCE_TAGS[cat as ExpenseCategory]?.length ?? 0) > 0
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Breadcrumbs />
      {currentStep > 0 && <ProgressBar currentStep={currentStep} />}

      <div className={cn("px-4 py-8", currentStep > 0 ? "pb-32" : "pb-12")}>
        <div className="mx-auto max-w-2xl space-y-6">

          {/* 現在の該当銘柄数(各ステップ共通) */}
          <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground tabular-nums" aria-live="polite">
            現在の該当銘柄: {matchedCount === null ? "…" : `${matchedCount}銘柄`}
            {currentStep >= 1 && `(選択中の出費カテゴリ${expenseCategories.length}件`}
            {currentStep >= 1 && maxInvestment ? ` / 予算${(maxInvestment / 10000).toLocaleString()}万円以内` : ""}
            {currentStep >= 1 && ")"}
          </p>

          {/* Step 0: タイプ選択 */}
          {currentStep === 0 && (
            <section className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-xl font-bold">あなたに近いタイプは?</h2>
                <p className="text-sm text-muted-foreground">
                  タイプを選ぶと、出費やお好みの設問がまとめて選択されます(あとで自由に調整できます)
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {TYPE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setExpenseCategories(preset.expenseCategories);
                      setPreferenceTags(preset.preferenceTags);
                      router.push("/onboarding?step=1");
                    }}
                    className="flex flex-col items-start gap-2 rounded-xl border border-border bg-card px-4 py-4 text-left transition-colors hover:border-primary/50 hover:bg-muted/50 active:scale-[0.98]"
                  >
                    <span className="text-2xl">{preset.emoji}</span>
                    <span className="text-sm font-medium leading-tight">{preset.label}</span>
                    <div className="flex flex-wrap gap-1">
                      {preset.chips.map((chip) => (
                        <span
                          key={chip}
                          className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground"
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => router.push("/onboarding?step=1")}
                className="w-full min-h-11 rounded-xl border border-border px-4 py-3.5 text-sm text-muted-foreground transition-colors hover:bg-muted/50"
              >
                じぶんで選ぶ →
              </button>

              <div className="space-y-2 rounded-xl border border-border p-4">
                <p className="text-sm font-medium">とりあえず見る</p>
                <p className="text-xs text-muted-foreground">
                  入力を省いて、予算{QUICK_BUDGET_MAN}万円・2人世帯の仮条件で結果の例を見られます(あとで条件を変えられます)。
                </p>
                <div className="flex flex-wrap gap-2">
                  {TYPE_PRESETS.slice(0, QUICK_PRESET_COUNT).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setExpenseCategories(preset.expenseCategories);
                        setPreferenceTags(preset.preferenceTags);
                        setMaxInvestment(QUICK_BUDGET_MAN * 10000);
                        setInvestmentInput(String(QUICK_BUDGET_MAN));
                        router.push(
                          buildResultsUrl(preset.expenseCategories, QUICK_BUDGET_MAN * 10000, 2, null, preset.preferenceTags, null, null)
                        );
                      }}
                      className="min-h-11 rounded-full border border-border px-3 text-xs hover:bg-muted/50"
                    >
                      {preset.emoji} {preset.label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-center text-xs">
                <Link href="/stocks" className="text-primary underline">診断せず、銘柄一覧から条件で探す</Link>
              </p>
            </section>
          )}

          {/* Step 1: 出費カテゴリ */}
          {currentStep === 1 && (
            <section className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-xl font-bold">あなたが毎月出費しているものは?</h2>
                <p className="text-sm text-muted-foreground">
                  該当する出費カテゴリを選んでください。優待でこの出費をカバーする銘柄を提案します。
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {EXPENSE_CATEGORIES.map((item) => (
                  <label
                    key={item}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-border px-4 py-3.5 transition-colors hover:bg-muted/50"
                  >
                    <Checkbox
                      checked={expenseCategories.includes(item)}
                      onCheckedChange={() => handleExpenseCategoryChange(item)}
                    />
                    <span className="text-sm font-medium">{item}</span>
                  </label>
                ))}
              </div>

              {/* 嗜好タグ: タグが定義されたカテゴリを選択した場合に表示 */}
              {categoriesWithTags.length > 0 && (
                <div className="space-y-3">
                  {categoriesWithTags.map((cat) => {
                    const tags = PREFERENCE_TAGS[cat as ExpenseCategory];
                    return (
                      <div
                        key={cat}
                        className="ml-2 border-l-2 border-primary/30 pl-3 space-y-2"
                      >
                        <p className="text-xs font-medium text-muted-foreground">
                          {cat}について、特に重視するものは?{" "}
                          <span className="font-normal">(任意・複数選択可)</span>
                        </p>
                        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                          {tags.map((tag) => (
                            <button
                              key={tag.id}
                              type="button"
                              onClick={() => togglePreferenceTag(tag.id)}
                              className={cn(
                                "flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-xs text-left transition-colors",
                                preferenceTags.includes(tag.id)
                                  ? "border-primary bg-primary/10 font-medium"
                                  : "border-border hover:bg-muted/50"
                              )}
                            >
                              <span>{tag.emoji}</span>
                              <span>{tag.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 車種サブ質問: 車関連費を選んだ時のみ表示 */}
              {hasCarCategory && (
                <div className="ml-2 mt-1 border-l-2 border-primary/30 pl-3 space-y-2">
                  <p className="text-sm font-medium">お車の種類は?</p>
                  <p className="text-xs text-muted-foreground">種類によって使える優待が変わります</p>
                  <div className="grid grid-cols-1 gap-2">
                    {VEHICLE_OPTIONS.map(({ label, value }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setVehicleType(vehicleType === value ? null : value)}
                        className={cn(
                          "rounded-lg border p-2.5 text-sm text-left transition-colors",
                          vehicleType === value
                            ? "border-primary bg-primary/10 font-medium"
                            : "border-border hover:bg-muted/50"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Step 2: 世帯人数 */}
          {currentStep === 2 && (
            <section className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-xl font-bold">あなたの世帯は何人ですか?</h2>
                <p className="text-sm text-muted-foreground">
                  ご家族の人数によって、優待を最大限活用する方法が変わります(後で家族分散の試算に使います)
                </p>
              </div>
              <RadioGroup
                value={String(householdSize)}
                onValueChange={(val) => setHouseholdSize(parseInt(val, 10))}
              >
                {HOUSEHOLD_OPTIONS.map(({ label, value }) => (
                  <div
                    key={value}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-4 transition-colors",
                      householdSize === value
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/50"
                    )}
                    onClick={() => setHouseholdSize(value)}
                  >
                    <RadioGroupItem
                      value={String(value)}
                      className="pointer-events-none"
                    />
                    <span className="text-sm font-medium">{label}</span>
                  </div>
                ))}
              </RadioGroup>
            </section>
          )}

          {/* Step 3: 今年度の優待予算 */}
          {currentStep === 3 && (
            <section className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-xl font-bold">今年度、優待に使える予算は?</h2>
                <p className="text-sm text-muted-foreground">
                  総資産ではなく、今年新たに優待用に投資できる金額の目安です。ボタンで選ぶか、数字で入力してください(例: 150 → 150万円。全角数字も自動で半角に変換します)
                </p>
                <p className="text-xs text-muted-foreground">
                  今年の予算で埋まらない月があっても大丈夫。来年以降も少しずつ買い足しながら、1年かけて優待カレンダーを完成させていけます。
                </p>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="予算の目安から選ぶ">
                {BUDGET_CHOICES.map((man) => (
                  <button
                    key={man}
                    type="button"
                    aria-pressed={parsedManYen === man}
                    onClick={() => {
                      setInvestmentInput(String(man));
                      setIsAnnualManuallyEdited(true);
                      setMaxInvestment(man * 10000);
                    }}
                    className={cn(
                      "min-h-11 rounded-full border px-4 text-sm transition-colors",
                      parsedManYen === man ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted/50"
                    )}
                  >
                    {man}万円
                  </button>
                ))}
              </div>
              <div
                className={cn(
                  "rounded-lg border px-4 py-4 transition-colors",
                  isInvestmentOverLimit
                    ? "border-destructive/50"
                    : isInvestmentValid
                    ? "border-primary bg-primary/5"
                    : "border-border"
                )}
              >
                <div className="flex items-center gap-2" data-credential-form="false">
                  <input
                    type="text"
                    name="prevent-autofill"
                    style={{ display: "none" }}
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    name="budget-annual-yutai"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    data-form-type="other"
                    data-1p-ignore="true"
                    data-lpignore="true"
                    data-protonpass-ignore="true"
                    value={investmentInput}
                    onChange={handleInvestmentInputChange}
                    placeholder="例: 150"
                    autoFocus
                    style={{ imeMode: "disabled" }}
                    className="w-full bg-transparent text-lg font-medium outline-none placeholder:text-muted-foreground/40"
                  />
                  <span className="shrink-0 text-sm font-medium text-muted-foreground">万円</span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">数字のみ入力できます(全角は自動で半角に変換)</p>
                {isInvestmentValid && (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    = {formatInvestmentLabel(parsedManYen * 10000)}
                  </p>
                )}
                {!isNaN(parsedManYen) && parsedManYen === 0 && investmentInput.length > 0 && (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    0より大きい金額を入力してください
                  </p>
                )}
                {isInvestmentOverLimit && (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    入力できる上限は {INVESTMENT_MAX_MAN_YEN.toLocaleString()}万円(10億円)です
                  </p>
                )}
              </div>

              {/* 長期プラン(任意): 資産に余裕があり、急いで揃える必要がない人向け */}
              <div className="rounded-lg border border-border p-4 space-y-3">
                <div className="space-y-1">
                  <p className="text-sm font-semibold">じっくり時間をかけて完成させたい方へ(任意)</p>
                  <p className="text-xs text-muted-foreground">
                    まとまった資産がある場合、無理に今年で揃える必要はありません。株式に使ってもよい総額の目安を入力すると、5年・10年かけて優待カレンダーを完成させる年間の推奨予算を計算します。
                  </p>
                </div>

                <div className="flex items-center gap-2" data-credential-form="false">
                  <input
                    type="text"
                    name="prevent-autofill"
                    style={{ display: "none" }}
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    name="budget-total-yutai"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    data-form-type="other"
                    data-1p-ignore="true"
                    data-lpignore="true"
                    data-protonpass-ignore="true"
                    value={totalBudgetInput}
                    onChange={handleTotalBudgetInputChange}
                    placeholder="例: 1000"
                    style={{ imeMode: "disabled" }}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring placeholder:text-muted-foreground/40"
                  />
                  <span className="shrink-0 text-sm text-muted-foreground">万円(総額)</span>
                </div>
                <p className="text-[11px] text-muted-foreground">半角数字のみ入力できます</p>

                {isTotalBudgetValid && (
                  <div className="flex gap-2">
                    {PLAN_YEARS_OPTIONS.map(({ label, value }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setPlanYears(planYears === value ? null : value)}
                        className={cn(
                          "flex-1 rounded-md border px-3 py-2 text-sm transition-colors",
                          planYears === value
                            ? "border-primary bg-primary/10 font-medium"
                            : "border-border hover:bg-muted/50"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {isTotalBudgetValid && recommendedAnnualManYen !== null && (
                  <div className="rounded-md bg-muted/50 p-3 space-y-2">
                    <p className="text-xs text-muted-foreground">
                      {formatInvestmentLabel(parsedTotalBudgetManYen * 10000)} ÷ {planYears}年 ={" "}
                      <span className="font-semibold text-foreground">
                        年間の目安 約{formatInvestmentLabel(Math.round(recommendedAnnualManYen) * 10000)}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={applyRecommendedAnnualBudget}
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      この金額を今年度の予算に反映する →
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Step 4: 確認 */}
          {currentStep === 4 && (
            <section className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-xl font-bold">入力内容の確認</h2>
                <p className="text-sm text-muted-foreground">
                  内容を確認して「結果を見る」を押してください
                </p>
              </div>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>主な出費</CardTitle>
                    <button
                      onClick={() => router.push("/onboarding?step=1")}
                      className="text-xs text-accent hover:underline"
                    >
                      修正
                    </button>
                  </div>
                </CardHeader>
                <CardContent>
                  {expenseCategories.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {expenseCategories.map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">未選択</p>
                  )}
                  {hasCarCategory && vehicleType && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      お車: {VEHICLE_LABELS[vehicleType] ?? vehicleType}
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* 嗜好タグ確認(選択がある場合のみ表示) */}
              {preferenceTags.length > 0 && (
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>嗜好タグ</CardTitle>
                      <button
                        onClick={() => router.push("/onboarding?step=1")}
                        className="text-xs text-accent hover:underline"
                      >
                        修正
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {preferenceTags.map((tagId) => {
                        const tag = ALL_PREFERENCE_TAGS_FLAT.find((t) => t.id === tagId);
                        return tag ? (
                          <span
                            key={tagId}
                            className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                          >
                            {tag.emoji} {tag.label}
                          </span>
                        ) : null;
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>世帯人数</CardTitle>
                    <button
                      onClick={() => router.push("/onboarding?step=2")}
                      className="text-xs text-accent hover:underline"
                    >
                      修正
                    </button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-medium">
                    {HOUSEHOLD_LABELS[householdSize] ?? `${householdSize}人`}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>今年度の優待予算</CardTitle>
                    <button
                      onClick={() => router.push("/onboarding?step=3")}
                      className="text-xs text-accent hover:underline"
                    >
                      修正
                    </button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-medium">
                    {maxInvestment === null
                      ? "未入力"
                      : formatInvestmentLabel(maxInvestment)}
                  </p>
                </CardContent>
              </Card>

              {totalStockBudget !== null && planYears !== null && (
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>長期プラン</CardTitle>
                      <button
                        onClick={() => router.push("/onboarding?step=3")}
                        className="text-xs text-accent hover:underline"
                      >
                        修正
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm font-medium">
                      総額 {formatInvestmentLabel(totalStockBudget)} を{planYears}年プランで完成
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      結果画面で年ごとの投資カレンダーを提案します
                    </p>
                  </CardContent>
                </Card>
              )}
            </section>
          )}
        </div>
      </div>

      {currentStep > 0 && (
        <NavigationButtons
          currentStep={currentStep}
          isNextDisabled={currentStep === 3 ? !isInvestmentValid : false}
          resultsHref={resultsHref}
        />
      )}
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        // 静的HTMLにも診断の説明を出す(JS読み込み前の表示と検索エンジン向け)
        <div className="mx-auto min-h-screen max-w-2xl space-y-3 px-4 py-8">
          <h1 className="text-xl font-bold">生活から株主優待を診断</h1>
          <p className="text-sm text-muted-foreground">
            毎月の出費カテゴリ・世帯人数・今年度の予算の目安を選ぶと、権利確定月が分散する株主優待の組み合わせの候補を表示します。
            入力は4ステップ以内で、個人情報の入力は不要です。入力内容はブラウザ内にだけ保存されます。
          </p>
          <p className="text-sm text-muted-foreground">読み込み中…</p>
          <p className="text-sm">
            <Link href="/stocks" className="text-primary underline">診断せず、銘柄一覧から条件で探す</Link>
          </p>
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
