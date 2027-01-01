// 遅れる代金のある会社の記録を、遅れの無い同じ会社の記録と比べて、誤りを探す（TST-08、設計書 8.12）。
// 予定の月と入る月は、エンジンの関数を使わずに、要件の決まり（BIZ-13）から求める。
import { describe, expect, it } from 'vitest';
import { type Balances, type Conditions, type Cost, createRun, type Delay, type Lot, placesOf, type Run, type State } from '../src/engine';
import { faultsOf } from './faults';
import { endsWith } from './helpers';

/** ある場所までの、いちばん先の記録の番号を、先頭から順に求める */
function follow(places: readonly number[]): (place: number) => number {
  let found = 0;
  return (place) => {
    while (found + 1 < places.length && places[found + 1]! <= place) found += 1;
    return found;
  };
}
const isSameLots = (a: readonly (Lot | Cost)[], b: readonly (Lot | Cost)[]): boolean =>
  a.length === b.length && a.every((lot, index) => lot.deal === b[index]!.deal && lot.amount === b[index]!.amount && ('month' in lot ? lot.month : 0) === ('month' in b[index]! ? b[index].month : 0));

/** 遅れても変わらない残高。売上と原価は、BIZ-16 */
const KEPT: readonly (keyof Balances)[] = ['sales', 'costOfSales', 'workInProgress', 'payable', 'advances', 'loan'];

/**
 * 遅れのある会社の記録の誤りを、すべて言葉で返す。`plain` は、遅れだけが無い、同じ会社の記録。
 * 2 つとも、不足のたびに元手を足して、終わりまで進めたもの。月と場所でそろえる（P63。`matchAt` は、片方が初めに不足した所で止まるので、使わない）
 */
export function delayFaultsOf(run: Run, plain: Run): string[] {
  const { conditions, records } = run;
  const { firstSales, growth, advanceRate, receiptLag, developmentMonths } = conditions;
  const { deal, months } = conditions.delay!;
  const sales = firstSales + growth * (deal - 1);
  const amount = sales - (sales * advanceRate) / 100;
  const dueMonth = deal + developmentMonths - 1 + receiptLag;
  const receiptMonth = dueMonth + months;
  const faults: string[] = [];
  const check = (ok: boolean, name: string): void => {
    if (!ok) faults.push(name);
  };

  // 入金の遅れは 1 件だけで、帳簿も状態も動かない（BIZ-14）。遅れた代金は、決めた月に、全部が 1 度に入る（BIZ-15）
  const [late, received] = [records.filter(({ kind }) => kind === 'late'), records.filter(({ kind }) => kind === 'receive-late')];
  check(late.length === 1 && late[0]!.month === dueMonth && late[0]!.deal === deal && late[0]!.amount === amount && late[0]!.entry === null && late[0]!.shortage === null, '入金の遅れ（BIZ-14）');
  check(late.every(({ position, state }) => JSON.stringify(state) === JSON.stringify(records[position - 1]!.state)), '入金の遅れで、状態が動く（BIZ-14）');
  check(received.length === 1 && received[0]!.month === receiptMonth && received[0]!.deal === deal && received[0]!.amount === amount, '遅れた入金（BIZ-15）');
  const receipts = records.filter(({ kind }) => kind === 'receive');
  check(receipts.every((record) => record.deal === record.month - receiptLag - developmentMonths + 1 && record.deal !== deal), 'ほかの入金の月（BIZ-10）');
  check(receipts.length === plain.records.filter(({ kind }) => kind === 'receive').length - 1, 'ほかの入金の件数');
  // 同じ月では、納品 → 遅れた入金 → その月の入金
  const inMonth = records.filter(({ month, kind }) => month === receiptMonth && (kind === 'deliver' || kind === 'receive-late' || kind === 'receive')).map(({ kind }) => kind);
  check(inMonth.join() === 'deliver,receive-late,receive', '遅れた入金の順（BIZ-01）');

  // 月と場所でそろえて、遅れの無い会社と比べる
  const [places, others] = [placesOf(run), placesOf(plain)];
  const [mine, theirs] = [follow(places), follow(others)];
  for (const place of [...new Set([...places, ...others])].sort((a, b) => a - b)) {
    const [position, other] = [mine(place), theirs(place)];
    const [state, usual]: readonly [State, State] = [records[position]!.state, plain.records[other]!.state];
    const isWaiting = position >= (late[0]?.position ?? Infinity) && position < (received[0]?.position ?? Infinity);
    const waiting = isWaiting ? amount : 0;
    const name = (what: string): string => `${position} ${records[position]!.kind}: ${what}`;
    check(KEPT.every((key) => state.balances[key] === usual.balances[key]), name('利益と、ほかの残高が、遅れで変わる（BIZ-16）'));
    check(state.balances.receivable === usual.balances.receivable + waiting, name('売掛金'));
    check(state.balances.cash - state.topUps === usual.balances.cash - usual.topUps - waiting, name('足した元手を除いた現金'));
    // まだ入っていない代金は、遅れている間だけ 1 件多い。並びは、受けた月の順のまま（ACC-04）
    check(isSameLots(state.receivables, isWaiting ? [...usual.receivables, { deal, amount }].sort((a, b) => a.deal - b.deal) : usual.receivables), name('まだ入っていない代金の内訳（ACC-04）'));
    check(isSameLots(state.works, usual.works) && isSameLots(state.payables, usual.payables), name('ほかの内訳'));
  }
  return faults;
}

/** 範囲の端の遅れ（TST-08） */
export const DELAY_ENDS: readonly Delay[] = [1, 12].flatMap((deal) => [1, 3].map((months) => ({ deal, months })));
export const delayed = (conditions: Conditions, delay: Delay): Run => createRun({ ...conditions, delay });

/** 調べた結果。記録は多いので、1 社ずつ作って調べ、残さない */
function surveyOf(developmentMonths: number) {
  const found = { books: [] as string[], delays: [] as string[], companies: 0, records: 0, most: 0, shortThenDelivered: 0, hasExample: false };
  const isMiddle = ({ records, firstShortage }: Run): boolean => firstShortage !== null && records.some(({ kind, position }) => kind === 'deliver' && position > firstShortage);
  for (const conditions of endsWith(developmentMonths)) {
    const plain = createRun(conditions);
    for (const delay of DELAY_ENDS) {
      const run = delayed(conditions, delay);
      const name = JSON.stringify(run.conditions);
      found.books.push(...faultsOf(run).slice(0, 3).map((fault) => `${name} ${fault}`));
      found.delays.push(...delayFaultsOf(run, plain).slice(0, 3).map((fault) => `${name} ${fault}`));
      found.companies += 1;
      found.records += run.records.length;
      found.most = Math.max(found.most, run.records.length);
      if (isMiddle(run) && isMiddle(plain)) {
        found.shortThenDelivered += 1;
        found.hasExample ||= conditions.capital === 0 && delay.deal === 1 && delay.months === 1;
      }
    }
  }
  return found;
}

/** 範囲の端の 672 通り × 遅れ 4 通り。開発の月数ごとにファイルを分けて、同時に動かす（delay-ends-*.test.ts） */
export function describeDelayEnds(developmentMonths: number): void {
  describe(`遅れのある、範囲の端の 2,688 通り。開発 ${developmentMonths} か月（TST-08）`, () => {
    const found = surveyOf(developmentMonths);

    it('どの記録の後でも、貸借・ACC-02・内訳の合計が合い、現金がマイナスにならず、端数が出ない（ENG-01〜04、ACC-01・02・04）', () => {
      expect([found.companies, found.records > 400_000]).toEqual([2688, true]);
      expect(found.books).toEqual([]);
    });

    it('入金の遅れは 1 件で、何も動かさない。遅れた代金は、決めた月に全部入る。売上・原価・利益の累計は、遅れの無い会社と同じ（BIZ-13〜16）', () => {
      expect(found.delays).toEqual([]);
      // 途中で不足し、その後に納品がある組でも比べている。初めの元手が 0 で、1 か月目の代金が 1 か月遅れる会社も入っている（P63）
      expect([found.shortThenDelivered > 300, found.hasExample]).toEqual([true, true]);
    });

    it('記録は、292 件を超えない（STP-06、設計書 8.4）', () => {
      expect(found.most).toBeLessThanOrEqual(292);
    });
  });
}
