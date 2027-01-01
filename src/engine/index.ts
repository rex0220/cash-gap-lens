// エンジンの公開 API（docs/architecture.md 3.7）。
//
// 純粋な TypeScript だけを置く。React・DOM・ブラウザーの API・外部の部品・現在時刻・乱数を使わない（要件 ENG-01）。
export {
  CONDITION_RANGES,
  type Conditions,
  type ConditionsResult,
  type Delay,
  type Diagnostic,
  type DiagnosticKind,
  type Loan,
  parseConditions,
  type Range,
  STANDARD,
} from './conditions';
export type { Account, Balances, Entry, Line } from './ledger';
export { type Cost, createRun, type Deal, dealOf, dueMonthOf, type Kind, type Lot, receiptMonthOf, type Run, type Shortage, type State, type TransactionRecord } from './run';
export {
  type BalanceSheet,
  type CashFlow,
  deliveryOf,
  type Gap,
  gapOf,
  type MonthEnd,
  monthEndsOf,
  orderOf,
  type Outcome,
  outcomeOf,
  type ProfitAndLoss,
  type Statements,
  statementsAt,
} from './statements';
export { changeConditions, keepAsBefore, type Move, openSession, reset, seek, type Session, step, stepBack, type StepUnit, toDivergence, toFirstShortage, topUp } from './session';
export { type Crossing, crossingOf, type Divergence, divergenceOf, type Match, matchAt, type Measure, placeOf, placesOf } from './compare';
export { type GrowthLimit, growthLimit } from './limit';
