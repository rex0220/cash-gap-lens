import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, type Delay, type Loan, openSession, type StepUnit } from '../src/engine';
import { decodeShare, encodeShare, type Shared, type ShareProblem } from '../src/share/url';
import { FIGURES, FIRST_VIEW, SPANS, TABS, type View } from '../src/share/view';
import { company, MAN } from './helpers';

// 共有 URL の書き方と検査（SHR-01〜05、設計書 5.12・6.10・8.10）。画面での開き方とコピーは、ui/share.test.tsx

const read = (text: string): Shared => {
  const result = decodeShare(text);
  if (!result.ok) throw new Error(`${result.problem}: ${text}`);
  return result.shared;
};
const problem = (text: string): ShareProblem | 'ok' => {
  const result = decodeShare(text);
  return result.ok ? 'ok' : result.problem;
};
/** 開いたものの中身。記録の列は長いので、条件だけにする。条件が同じなら、記録も同じ */
const inside = ({ session: { run, before, position, reached }, isComparing, view, unit }: Shared) => ({ now: run.conditions, was: before && before.conditions, isComparing, position, reached, view, unit });
type Inside = ReturnType<typeof inside>;
const view = (changes: Partial<View> = {}): View => ({ ...FIRST_VIEW, ...changes });

const FLAT = company();
const GROWING = company({ growth: 300_000 });
const LONG = company({ developmentMonths: 4 });
const LATE = company({ delay: { deal: 1, months: 1 } });
/** 手で書いた URL と、その意味。条件は、標準との違いだけを、円で書く */
const BY_HAND: readonly (readonly [text: string, Inside])[] = [
  ['v=1&now=200.100.0.80.2.0.0&at=0', { now: FLAT, was: null, isComparing: false, position: 0, reached: 0, view: view(), unit: 'transaction' }],
  ['v=1&now=200.100.30.80.2.0.0&was=200.100.0.80.2.0.0&cmp=1&at=10', { now: GROWING, was: FLAT, isComparing: true, position: 10, reached: 10, view: view(), unit: 'transaction' }],
  // 「前」はあるが、比べていない（5.9）。足した後に、不足へ戻った所
  ['v=1&now=200.100.30.80.2.0.0&was=200.100.0.80.2.0.0&at=10&to=14&unit=month', { now: GROWING, was: FLAT, isComparing: false, position: 10, reached: 14, view: view(), unit: 'month' }],
  [
    'v=1&now=0.100.7.95.1.1.50.300.2.35&was=1000.100.50.50.0.0.10.1.1.2&cmp=1&at=0&to=3&fig=flow&tab=versus&span=12&ahead=0&unit=month',
    {
      now: company({ capital: 0, growth: 70_000, costRate: 95, receiptLag: 1, paymentLag: 1, advanceRate: 50, loan: { amount: 3_000_000, borrowMonth: 2, repayMonth: 35 } }),
      was: company({ capital: 10_000_000, growth: 500_000, costRate: 50, receiptLag: 0, paymentLag: 0, advanceRate: 10, loan: { amount: 10_000, borrowMonth: 1, repayMonth: 2 } }),
      isComparing: true,
      position: 0,
      reached: 3,
      view: { figure: 'flow', tab: 'versus', span: 12, isAhead: false },
      unit: 'month',
    },
  ],
  ['v=1&now=200.100.30.80.2.0.0&was=200.100.30.80.2.0.0&cmp=1&at=2&tab=limit&span=36', { now: GROWING, was: GROWING, isComparing: true, position: 2, reached: 2, view: view({ tab: 'limit', span: 36 }), unit: 'transaction' }], // 比べていて、条件が同じ
  // 版 2: いまの会社、「前」、両方の開発が 2 か月以上（SHR-04）
  ['v=2&now=200.100.0.80.2.0.0.4&was=200.100.0.80.2.0.0.1&cmp=1&at=17', { now: LONG, was: FLAT, isComparing: true, position: 17, reached: 17, view: view(), unit: 'transaction' }],
  ['v=2&now=200.100.30.80.2.0.0.1&was=200.100.0.80.2.0.0.6.100.3.12&at=2&to=9&tab=versus', { now: GROWING, was: company({ developmentMonths: 6, loan: { amount: 1_000_000, borrowMonth: 3, repayMonth: 12 } }), isComparing: false, position: 2, reached: 9, view: view({ tab: 'versus' }), unit: 'transaction' }],
  ['v=2&now=73.100.7.95.1.1.50.2.300.2.35&at=0', { now: company({ capital: 730_000, growth: 70_000, costRate: 95, receiptLag: 1, paymentLag: 1, advanceRate: 50, developmentMonths: 2, loan: { amount: 3_000_000, borrowMonth: 2, repayMonth: 35 } }), was: null, isComparing: false, position: 0, reached: 0, view: view(), unit: 'transaction' }],
  // 版 3: いまの会社、「前」、両方に遅れる代金がある。数は 8・10・11・13 個（SHR-05）
  ['v=3&now=200.100.0.80.2.0.0.1.1.1&was=200.100.0.80.2.0.0.1&cmp=1&at=10', { now: LATE, was: FLAT, isComparing: true, position: 10, reached: 10, view: view(), unit: 'transaction' }],
  ['v=3&now=200.100.0.80.2.0.0.1.100.3.12&was=200.100.0.80.2.0.0.1.12.3&at=2', { now: company({ loan: { amount: 1_000_000, borrowMonth: 3, repayMonth: 12 } }), was: company({ delay: { deal: 12, months: 3 } }), isComparing: false, position: 2, reached: 2, view: view(), unit: 'transaction' }],
  ['v=3&now=73.100.7.95.1.1.50.2.6.3.300.2.35&was=200.100.0.80.2.0.0.4.3.2&cmp=1&at=0&to=5&fig=flow', { now: company({ capital: 730_000, growth: 70_000, costRate: 95, receiptLag: 1, paymentLag: 1, advanceRate: 50, developmentMonths: 2, delay: { deal: 6, months: 3 }, loan: { amount: 3_000_000, borrowMonth: 2, repayMonth: 35 } }), was: company({ developmentMonths: 4, delay: { deal: 3, months: 2 } }), isComparing: true, position: 0, reached: 5, view: view({ figure: 'flow' }), unit: 'transaction' }],
];

describe('書き方（SHR-01・SHR-03）', () => {
  it.each(BY_HAND)('%s', (text, meaning) => {
    expect(inside(read(text))).toEqual(meaning);
    expect(encodeShare(read(text))).toBe(text);
    const { now, was, isComparing, position, reached, view: seen, unit } = meaning;
    expect(encodeShare({ session: openSession(now, was, { position, reached }), isComparing, view: seen, unit })).toBe(text);
  });

  it('設計書の例は、「伸びる会社」の、3 か月目の不足（5.12）', () => {
    const { run, position } = read(BY_HAND[1]![0]).session;
    expect(run.records[position]).toMatchObject({ month: 3, kind: 'shortage', shortage: { short: 120_000 } });
  });

  it('版 2 の例は、「開発が長い会社」の、5 か月目の不足（6.10）', () => {
    const { run, position } = read('v=2&now=200.100.0.80.2.0.0.4&was=200.100.0.80.2.0.0.1&cmp=1&at=17').session;
    expect(run.records[position]).toMatchObject({ month: 5, kind: 'shortage', shortage: { short: 800_000 } });
  });

  it('版 3 の例は、「1 か月目の代金の遅れ」の、3 か月目の不足（8.10）', () => {
    const { run, position } = read('v=3&now=200.100.0.80.2.0.0.1.1.1&was=200.100.0.80.2.0.0.1&cmp=1&at=10').session;
    expect(run.records[position]).toMatchObject({ month: 3, kind: 'shortage', shortage: { short: 400_000 } });
  });

  it('どちらかに遅れがあれば版 3。無くて、どちらかの開発が 2 か月以上なら版 2、どちらでもなければ版 1（SHR-04・05）', () => {
    const versionOf = (now: Conditions, was: Conditions | null): string => encodeShare({ session: openSession(now, was), isComparing: false, view: FIRST_VIEW, unit: 'transaction' }).slice(0, 4);
    expect([versionOf(FLAT, null), versionOf(FLAT, GROWING), versionOf(LONG, null), versionOf(LONG, FLAT), versionOf(FLAT, LONG), versionOf(LONG, LONG)]).toEqual(['v=1&', 'v=1&', 'v=2&', 'v=2&', 'v=2&', 'v=2&']);
    expect([versionOf(LATE, null), versionOf(LATE, FLAT), versionOf(FLAT, LATE), versionOf(LATE, LONG), versionOf(LONG, LATE), versionOf(company({ developmentMonths: 4, delay: { deal: 1, months: 1 } }), null)]).toEqual(Array(6).fill('v=3&'));
  });

  it('鍵の順が違っても、意味は同じ。書くときは、いつも同じ順', () => {
    for (const [text, meaning] of BY_HAND) {
      const turned = text.split('&').reverse().join('&');
      expect(inside(read(turned))).toEqual(meaning);
      expect(encodeShare(read(turned))).toBe(text);
    }
  });

  /** 同じ順で出る、でたらめな数（0 以上 below 未満の整数） */
  function pickerFrom(seed: number): (below: number) => number {
    let now = seed;
    return (below) => {
      now = (Math.imul(now, 1_103_515_245) + 12_345) >>> 0;
      return Math.floor((now / 2 ** 32) * below);
    };
  }

  it('でたらめな状態と見え方で、読み戻すと同じになり、もう一度書くと同じ文字になる。版 1 は 144 文字、版 2 は 148 文字、版 3 は 158 文字に収まる', () => {
    const pick = pickerFrom(20261230);
    const among = <T,>(all: readonly T[]): T => all[pick(all.length)]!;
    const loanOf = (): Loan => {
      const borrowMonth = 1 + pick(35);
      return { amount: (1 + pick(300)) * MAN, borrowMonth, repayMonth: borrowMonth + 1 + pick(36 - borrowMonth) };
    };
    const delayOf = (): Delay => ({ deal: 1 + pick(12), months: 1 + pick(3) });
    // 半分は元手を少なくして、不足を足して先へ進んだ状態も、十分に試す
    const conditionsOf = (): Conditions => company({ capital: pick(pick(2) === 0 ? 1001 : 101) * MAN, growth: pick(51) * MAN, costRate: 50 + pick(46), receiptLag: pick(3), paymentLag: pick(2), advanceRate: pick(6) * 10, developmentMonths: pick(2) === 0 ? 1 : 1 + pick(6), delay: pick(3) === 0 ? delayOf() : null, loan: pick(2) === 0 ? null : loanOf() });
    const seen = new Map<string, string>();
    const counts = { withBefore: 0, comparing: 0, passed: 0, moved: 0, first: 0, second: 0, onlyBefore: 0, onlyBeforeLate: 0, bothLate: 0, longest: [0, 0, 0] };
    for (let count = 0; count < 2000; count += 1) {
      const [now, was] = [conditionsOf(), pick(3) === 0 ? null : conditionsOf()];
      const { records } = createRun(now);
      const reached = pick(records.length);
      const position = pick(2) === 0 ? reached : pick(reached + 1);
      const shared: Shared = { session: openSession(now, was, { position, reached }), isComparing: was !== null && pick(2) === 0, view: { figure: among(FIGURES), tab: among(TABS), span: among(SPANS), isAhead: pick(2) === 0 }, unit: among<StepUnit>(['transaction', 'month']) };
      const text = encodeShare(shared);
      expect(inside(read(text))).toEqual(inside(shared));
      expect(encodeShare(read(text))).toBe(text);
      expect(text).toMatch(/^[a-z\d.&=]+$/); // 符号化の要る文字は無い
      const isLate = now.delay !== null || (was !== null && was.delay !== null);
      const isLong = now.developmentMonths !== 1 || (was !== null && was.developmentMonths !== 1);
      const version = isLate ? 3 : isLong ? 2 : 1;
      expect(text.slice(0, 4)).toBe(`v=${version}&`);
      // 違うものは、違う文字になる
      const all = JSON.stringify(inside(shared));
      expect(seen.get(text) ?? all).toBe(all);
      seen.set(text, all);
      counts.withBefore += Number(was !== null);
      counts.comparing += Number(shared.isComparing);
      counts.passed += Number(records.slice(0, reached).some(({ kind }) => kind === 'shortage'));
      counts.moved += Number(position < reached);
      counts.first += Number(version === 1);
      counts.second += Number(version === 2);
      counts.onlyBefore += Number(version === 2 && now.developmentMonths === 1);
      counts.onlyBeforeLate += Number(isLate && now.delay === null);
      counts.bothLate += Number(now.delay !== null && was !== null && was.delay !== null);
      counts.longest[version - 1] = Math.max(counts.longest[version - 1]!, text.length + 1);
    }
    expect([counts.withBefore > 1000, counts.comparing > 500, counts.passed > 200, counts.moved > 800, counts.first > 200, counts.second > 300, counts.onlyBefore > 50, counts.onlyBeforeLate > 100, counts.bothLate > 50, counts.longest[0]! <= 144, counts.longest[1]! <= 148, counts.longest[2]! <= 158], JSON.stringify(counts)).toEqual(Array(12).fill(true));
  });

  it('見え方と単位の、すべての組を書いて読み戻す（SHR-03）', () => {
    const session = openSession(FLAT);
    const texts = FIGURES.flatMap((figure) => TABS.flatMap((tab) => SPANS.flatMap((span) => [true, false].flatMap((isAhead) => (['transaction', 'month'] as const).map((unit) => {
      const shared: Shared = { session, isComparing: false, view: { figure, tab, span, isAhead }, unit };
      expect(inside(read(encodeShare(shared)))).toEqual(inside(shared));
      return encodeShare(shared);
    })))));
    expect([texts.length, new Set(texts).size]).toEqual([128, 128]);
  });

  it('いちばん長くなる書き方でも、# を入れて、版 1 は 144 文字、版 2 は 148 文字、版 3 は 158 文字（P67）', () => {
    const text = 'v=1&now=1000.100.50.95.2.1.50.300.35.36&was=1000.100.50.95.2.1.50.300.35.36&cmp=1&at=178&to=179&fig=flow&tab=history&span=36&ahead=0&unit=month';
    const second = text.replace('v=1', 'v=2').replaceAll('.50.300.', '.50.6.300.');
    const third = second.replace('v=2', 'v=3').replaceAll('.50.6.300.', '.50.6.12.3.300.');
    expect([problem(text), text.length + 1, problem(second), second.length + 1, problem(third), third.length + 1]).toEqual(['ok', 144, 'ok', 148, 'ok', 158]);
  });
});

describe('検査（SHR-02）', () => {
  const GOOD = 'v=1&now=200.100.30.80.2.0.0&at=10';
  const FULL = 'v=1&now=200.100.30.80.2.0.0.100.3.12&was=200.100.0.80.2.0.0.50.1.36&cmp=1&at=4&to=9&fig=flow&tab=versus&span=12&ahead=0&unit=month';
  /** 版 2。いまの会社の開発は 4 か月、「前」は 1 か月 */
  const SECOND = 'v=2&now=200.100.0.80.2.0.0.4&was=200.100.0.80.2.0.0.1&cmp=1&at=17';
  /** 版 3。いまの会社は、6 か月目の代金が 1 か月遅れる。「前」は遅れない */
  const THIRD = 'v=3&now=200.100.0.80.2.0.0.1.6.1&was=200.100.0.80.2.0.0.1&cmp=1&at=30';
  /** 借入もある */
  const THIRD_FULL = THIRD.replace('.1.6.1&', '.1.6.1.100.3.12&');
  const without = (key: string, text = GOOD): string => text.split('&').filter((item) => !item.startsWith(`${key}=`)).join('&');
  const put = (key: string, value: string, text = GOOD): string => (text.split('&').some((item) => item.startsWith(`${key}=`)) ? text.split('&').map((item) => (item.startsWith(`${key}=`) ? `${key}=${value}` : item)).join('&') : `${text}&${key}=${value}`);
  /** 条件の数を 1 つ替える。GOOD は 7 つ、FULL は 10 個、SECOND は 8 つ、THIRD は 10 個、THIRD_FULL は 13 個 */
  const swap = (at: number, value: string, key: 'now' | 'was' = 'now', text = FULL): string => put(key, text.split('&').find((item) => item.startsWith(`${key}=`))!.slice(4).split('.').map((each, index) => (index === at ? value : each)).join('.'), text);

  it('元にするものは、どちらも読める', () => {
    expect([problem(GOOD), problem(FULL), problem(SECOND), problem(THIRD), problem(THIRD_FULL), swap(0, '200')]).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', FULL]);
  });

  /** 設計書 5.12 の表の順。前の行ほど、先に見つかる */
  const BAD: Readonly<Record<string, readonly [ShareProblem, readonly string[]]>> = {
    '1. 長さ・文字・並び・重なった鍵': [
      'unreadable',
      ['', '#', `${GOOD}&`, `&${GOOD}`, GOOD.replace('&', '&&'), `${GOOD}&tab`, `${GOOD}&tab=`, `${GOOD}&=1`, `${GOOD}&tab=limit=1`, `${GOOD}&at=10`, `${GOOD}&at=11`, `${GOOD}&v=1`, GOOD.replaceAll('&', ';'), put('tab', '%6cimit'), put('tab', 'LIMIT'), GOOD.replace('v=', 'V='), ` ${GOOD}`, `${GOOD}\n`, put('at', '-1'), put('at', '+1'), put('at', '１'), put('now', '200,100,30,80,2,0,0'), `${GOOD}&tab=${'9'.repeat(2000)}`, `v=4&${'a'.repeat(2000)}=1`],
    ],
    '2. 版の書き方': ['unreadable', [without('v'), ...['0', '01', '1.0', 'one', '2.5'].map((v) => put('v', v))]],
    '2. 新しい版': ['newer', [put('v', '4'), put('v', '4', SECOND), put('v', '4', THIRD), put('v', '10'), 'v=4', 'v=4&now=what&new=thing', 'v=99999999999999999999999']],
    '3. 知らない鍵・足りない鍵・「前」の無い「比べる」': ['unreadable', [`${GOOD}&x=1`, `${GOOD}&e=growing`, `${GOOD}&constructor=1`, without('now'), without('at'), 'v=1', 'v=2', 'v=3', `${SECOND}&x=1`, `${THIRD}&x=1`, `${GOOD}&cmp=1`, without('was', FULL), put('cmp', '1', put('now', '9999.1.1.1.1.1.1'))]],
    '4. 数の書き方と、数の個数': [
      'unreadable',
      [
        ...['0200', '200.', '.200', '2e2', 'x', '9'.repeat(400), '9007199254740993', ''].map((value) => swap(0, value)),
        ...['200.100.30.80.2.0', '200.100.30.80.2.0.0.100', '200.100.30.80.2.0.0.100.3', '200.100.30.80.2.0.0.100.3.12.1', '200', '200..30.80.2.0.0'].flatMap((value) => [put('now', value), put('was', value)]),
        swap(9, '012'),
        swap(0, '0200', 'was'),
        ...['010', '1.5', '10.', 'x', '9'.repeat(400)].flatMap((value) => [put('at', value), put('to', value)]),
        swap(0, '2000', 'now', put('at', '010')), // 範囲の外より先に見つかる
      ],
    ],
    '4. 数の個数が、版と合わない': [
      'unreadable',
      [
        put('v', '2'), put('v', '2', FULL), put('v', '1', SECOND), put('was', '200.100.0.80.2.0.0', SECOND), put('now', '200.100.0.80.2.0.0', SECOND),
        ...['200.100.0.80.2.0.0.4.100', '200.100.0.80.2.0.0.4.100.3', '200.100.0.80.2.0.0.4.100.3.12.1', '200.100.0.80.2.0.0.04', '200.100.0.80.2.0.0.4.'].flatMap((value) => [put('now', value, SECOND), put('was', value, SECOND)]),
        put('now', '200.100.30.80.2.0.0.1.100.3.12', FULL), // 版 1 に、開発の月数を書いたもの
      ],
    ],
    '4. 版 2 なのに、どちらの開発も 1 か月': ['unreadable', [swap(7, '1', 'now', SECOND), 'v=2&now=200.100.0.80.2.0.0.1&at=0', 'v=2&now=200.100.0.80.2.0.0.1.100.3.12&at=0', swap(0, '2000', 'now', swap(7, '1', 'now', SECOND))]],
    '4. 版 3 の、数の個数': [
      'unreadable',
      [
        put('v', '1', THIRD), put('v', '2', THIRD), put('v', '2', THIRD_FULL), put('v', '3'), // 版 1 に 10 個と 8 つ、版 2 に 10 個や 13 個、版 3 に 7 つ
        ...['200.100.0.80.2.0.0', '200.100.0.80.2.0.0.1.6', '200.100.0.80.2.0.0.1.6.1.100.3', '200.100.0.80.2.0.0.1.6.1.100.3.12.1', '200.100.0.80.2.0.0.1.06.1', '200.100.0.80.2.0.0.1.6.', '200.100.0.80.2.0.0.1..1'].flatMap((value) => [put('now', value, THIRD), put('was', value, THIRD)]),
      ],
    ],
    '4. 版 3 なのに、どちらにも遅れが無い': [
      'unreadable',
      [
        put('v', '3', SECOND), put('now', '200.100.0.80.2.0.0.1', THIRD), put('now', '200.100.0.80.2.0.0.1.100.3.12', THIRD), 'v=3&now=200.100.0.80.2.0.0.4&at=0',
        'v=3&now=1001.100.0.80.2.0.0.1&at=0', // 範囲の外より先に見つかる（P68）
        put('now', '200.100.0.80.2.0.0.1.100.12.12', THIRD), // 組み合わせの誤りより先
      ],
    ],
    '4. 見え方・単位と、省くはずのもの': [
      'unreadable',
      [put('to', '10'), put('to', '4', FULL), put('cmp', '0', FULL), put('cmp', '2', FULL), put('cmp', '01', FULL), put('fig', 'gap'), put('fig', 'bars'), put('tab', 'tables'), put('tab', 'constructor'), put('span', '6'), put('span', '18'), put('span', '012'), put('span', '12.'), put('ahead', '1'), put('ahead', '2'), put('ahead', '00'), put('unit', 'transaction'), put('unit', 'week'), swap(0, '2000', 'now', put('span', '6', FULL))],
    ],
    '5. 条件が範囲の外': [
      'out-of-range',
      [
        swap(0, '1001'), swap(1, '101'), swap(1, '99'), swap(1, '0'), swap(2, '51'), swap(3, '49'), swap(3, '96'), swap(4, '3'), swap(5, '2'), swap(6, '60'), swap(6, '15'), swap(7, '0'), swap(7, '301'), swap(8, '0'), swap(8, '36'), swap(9, '1'), swap(9, '37'), swap(0, '9007199254740992'),
        swap(0, '1001', 'was'), swap(9, '37', 'was'),
        swap(9, '3', 'now', swap(0, '1001', 'was')), // 組み合わせの誤りもあるが、範囲の外を知らせる
        swap(9, '3', 'now', swap(0, '1001')),
        ...['0', '7', '4000'].flatMap((months) => [swap(7, months, 'now', SECOND), swap(7, months, 'was', SECOND)]),
        'v=2&now=200.100.0.80.2.0.0.0&at=0',
        // 遅れる代金は 1〜12 か月目、月数は 1〜3 か月（SHR-05）
        ...[THIRD, THIRD_FULL].flatMap((text) => [swap(8, '0', 'now', text), swap(8, '13', 'now', text), swap(9, '0', 'now', text), swap(9, '4', 'now', text), swap(7, '7', 'now', text)]),
        put('was', '200.100.0.80.2.0.0.1.13.1', THIRD), put('was', '200.100.0.80.2.0.0.1.1.4', THIRD), put('was', '200.100.0.80.2.0.0.1.0.0', put('now', '200.100.0.80.2.0.0.1', THIRD)),
        swap(12, '3', 'now', swap(8, '13', 'now', THIRD_FULL)), // 組み合わせの誤りもある
      ],
    ],
    '5. 返す月が、借りる月より後でない': ['conflict', [swap(9, '3'), swap(9, '2'), swap(8, '35', 'now', swap(9, '35')), swap(8, '35', 'was', swap(9, '34', 'was')), swap(9, '3', 'now', put('at', '9999', put('to', '1', FULL))), put('now', '200.100.0.80.2.0.0.4.100.12.12', SECOND), swap(12, '3', 'now', THIRD_FULL), swap(12, '2', 'now', THIRD_FULL)]],
    '6. 記録の番号': ['out-of-range', [put('at', '9999'), put('to', '9999'), put('to', '9'), put('to', '3', FULL), put('at', '9007199254740992'), put('at', '175', SECOND), put('at', '144', THIRD)]],
  };
  it.each(Object.entries(BAD))('%s', (_, [expected, texts]) => {
    for (const text of texts) expect([text.slice(0, 200), problem(text)]).toEqual([text.slice(0, 200), expected]);
  });

  it('最後の記録までは開ける。その次は、無い。「前」の記録の数とは関係が無い', () => {
    for (const now of [FLAT, GROWING, company({ loan: { amount: MAN, borrowMonth: 1, repayMonth: 2 } }), LONG, LATE, company({ delay: { deal: 6, months: 1 } })]) {
      const last = createRun(now).records.length - 1;
      const write = (position: number, reached: number): string => put('at', String(position), put('to', String(reached), encodeShare({ session: openSession(now, FLAT), isComparing: true, view: FIRST_VIEW, unit: 'transaction' })));
      expect([problem(put('at', String(last), without('to', write(0, 1)))), problem(write(0, last)), problem(write(last - 1, last)), problem(write(0, last + 1)), problem(put('at', String(last + 1), without('to', write(0, 1))))]).toEqual(['ok', 'ok', 'ok', 'out-of-range', 'out-of-range']);
    }
  });

  it('2,000 文字までは、中身で決まる', () => {
    const long = (length: number): string => `v=4&x=${'1'.repeat(length - 6)}`;
    expect([long(2000).length, problem(long(2000)), problem(long(2001))]).toEqual([2000, 'newer', 'unreadable']);
  });

  it('1 文字ずつ、消す・替える・足すをしても、例外は出ない。読めたら、もう一度書いて、また読める', () => {
    const counts = { ok: 0, no: 0 };
    for (const [text] of BY_HAND) {
      for (let at = 0; at <= text.length; at += 1) {
        for (const letter of ['', '0', '1', '.', '&', '=', 'a', '-', '%', ' ', 'é', '\u0000', '\ud800']) {
          for (const skip of [0, 1]) {
            const result = decodeShare(text.slice(0, at) + letter + text.slice(at + skip));
            counts[result.ok ? 'ok' : 'no'] += 1;
            if (result.ok) expect(inside(read(encodeShare(result.shared)))).toEqual(inside(result.shared));
          }
        }
      }
    }
    expect([counts.ok > 100, counts.no > 5000], JSON.stringify(counts)).toEqual([true, true]);
  });

  it('返した会社の状態は、書き換えられない（ENG-03）', () => {
    const { session } = read(FULL);
    expect([session, session.run, session.run.conditions, session.run.conditions.loan, session.before].every(Object.isFrozen)).toBe(true);
  });
});
