// 実験の条件（要件 7.1、設計書 3.8・6.3・8.3）。画面に出す順に並べる。金額は円。
//
// 共有 URL に入る予定なので、公開した後は中身を変えない。直すときは `growing-2` のように足す（SHR-01）。
// 後の版で標準の値を変えても意味が変わらないように、標準と同じ値も全部書く（AD-11）。
import type { Conditions } from '../engine';

export type ExperimentId = 'flat-1' | 'growing-1' | 'limit-1' | 'early-receipt-1' | 'advance-1' | 'late-payment-1' | 'loan-1' | 'long-1' | 'long-advance-1' | 'delay-first-1' | 'delay-sixth-1';

export interface Experiment {
  readonly id: ExperimentId;
  /** 開いたときに「前」に入れる実験（EXP-02） */
  readonly before: ExperimentId | null;
  readonly conditions: Conditions;
}

/** 書き換えて次の結果を変えられないように、中の組（遅れる代金、借入）まで凍結する（ENG-03）。engine からは型だけを使うので、engine の `frozen` は読み込まない */
function fixed(experiment: Experiment): Experiment {
  Object.freeze(experiment.conditions.delay);
  Object.freeze(experiment.conditions.loan);
  Object.freeze(experiment.conditions);
  return Object.freeze(experiment);
}

/** 公開したころに無かった項目を除いた形 */
type Without<Key extends keyof Conditions> = Omit<Experiment, 'conditions'> & { readonly conditions: Omit<Conditions, Key> };

/** v1.0.0 で公開した 7 つ。開発の月数も、入金の遅れも無かったころの形のまま、書き直さない（SHR-01） */
type FirstExperiment = Without<'developmentMonths' | 'delay'>;
const FIRST: readonly FirstExperiment[] = [
  // 横ばいの会社
  {
    id: 'flat-1',
    before: null,
    conditions: { capital: 2_000_000, firstSales: 1_000_000, growth: 0, costRate: 80, receiptLag: 2, paymentLag: 0, advanceRate: 0, loan: null },
  },
  // 伸びる会社
  {
    id: 'growing-1',
    before: 'flat-1',
    conditions: { capital: 2_000_000, firstSales: 1_000_000, growth: 300_000, costRate: 80, receiptLag: 2, paymentLag: 0, advanceRate: 0, loan: null },
  },
  // 伸びの上限
  {
    id: 'limit-1',
    before: null,
    conditions: { capital: 2_000_000, firstSales: 1_000_000, growth: 200_000, costRate: 80, receiptLag: 2, paymentLag: 0, advanceRate: 0, loan: null },
  },
  // 入金を早める
  {
    id: 'early-receipt-1',
    before: 'growing-1',
    conditions: { capital: 2_000_000, firstSales: 1_000_000, growth: 300_000, costRate: 80, receiptLag: 1, paymentLag: 0, advanceRate: 0, loan: null },
  },
  // 前金をもらう
  {
    id: 'advance-1',
    before: 'growing-1',
    conditions: { capital: 2_000_000, firstSales: 1_000_000, growth: 300_000, costRate: 80, receiptLag: 2, paymentLag: 0, advanceRate: 30, loan: null },
  },
  // 支払いを遅らせる。すき間が取引先へ移るだけなので、良い方法として勧めない（EXP-01）
  {
    id: 'late-payment-1',
    before: 'growing-1',
    conditions: { capital: 2_000_000, firstSales: 1_000_000, growth: 300_000, costRate: 80, receiptLag: 2, paymentLag: 1, advanceRate: 0, loan: null },
  },
  // 借りてつなぐ
  {
    id: 'loan-1',
    before: 'growing-1',
    conditions: {
      capital: 2_000_000,
      firstSales: 1_000_000,
      growth: 300_000,
      costRate: 80,
      receiptLag: 2,
      paymentLag: 0,
      advanceRate: 0,
      loan: { amount: 1_000_000, borrowMonth: 3, repayMonth: 12 },
    },
  },
];

/** 開発は 1 か月。足す場所は `Conditions` の型と同じにする。どの実験かは、項目の並ぶ順まで含めて比べるため（AD-19） */
const withDevelopment = ({ conditions: { loan, ...rest }, ...experiment }: FirstExperiment): LongExperiment => ({ ...experiment, conditions: { ...rest, developmentMonths: 1, loan } });

/** v1.1.0 で足した 2 つ。入金の遅れが無かったころの形のまま、書き直さない。項目の並ぶ順も、型と同じにする */
type LongExperiment = Without<'delay'>;
const LONG: readonly LongExperiment[] = [
  // 開発が長い会社
  {
    id: 'long-1',
    before: 'flat-1',
    conditions: { capital: 2_000_000, firstSales: 1_000_000, growth: 0, costRate: 80, receiptLag: 2, paymentLag: 0, advanceRate: 0, developmentMonths: 4, loan: null },
  },
  // 長い開発で前金をもらう。どの会社でももらえる、とは書かない（EXP-06）
  {
    id: 'long-advance-1',
    before: 'long-1',
    conditions: { capital: 2_000_000, firstSales: 1_000_000, growth: 0, costRate: 80, receiptLag: 2, paymentLag: 0, advanceRate: 30, developmentMonths: 4, loan: null },
  },
];

/** どの代金も遅れない。足す場所は、`withDevelopment` と同じ決め方 */
const withDelay = ({ conditions: { loan, ...rest }, ...experiment }: LongExperiment): Experiment => ({ ...experiment, conditions: { ...rest, delay: null, loan } });

/** v1.3.0 で足した 2 つ（EXP-07）。違うのは、遅れが起きる月だけ */
const LATE: readonly Experiment[] = [
  // 1 か月目の代金の遅れ
  {
    id: 'delay-first-1',
    before: 'flat-1',
    conditions: { capital: 2_000_000, firstSales: 1_000_000, growth: 0, costRate: 80, receiptLag: 2, paymentLag: 0, advanceRate: 0, developmentMonths: 1, delay: { deal: 1, months: 1 }, loan: null },
  },
  // 6 か月目の代金の遅れ
  {
    id: 'delay-sixth-1',
    before: 'flat-1',
    conditions: { capital: 2_000_000, firstSales: 1_000_000, growth: 0, costRate: 80, receiptLag: 2, paymentLag: 0, advanceRate: 0, developmentMonths: 1, delay: { deal: 6, months: 1 }, loan: null },
  },
];

export const EXPERIMENTS: readonly Experiment[] = Object.freeze([...[...FIRST.map(withDevelopment), ...LONG].map(withDelay), ...LATE].map(fixed));
