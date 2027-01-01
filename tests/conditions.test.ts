import { describe, expect, it } from 'vitest';
import { CONDITION_RANGES, parseConditions, STANDARD } from '../src/engine';
import { conditions, type Json } from './helpers';

/** 借りる月と返す月がいちばん離れた借入。片方の月だけを端から端まで変えられる */
const loan = (changes: Json = {}): Json => ({ amount: 1_000_000, borrowMonth: 1, repayMonth: 36, ...changes });
/** 遅れる代金 */
const delay = (changes: Json = {}): Json => ({ deal: 1, months: 1, ...changes });
const without = (json: Json, ...keys: string[]): Json => Object.fromEntries(Object.entries(json).filter(([key]) => !keys.includes(key)));

/** 知らせを「種類 場所」の並びにする。順と件数も確かめられる */
const faults = (input: unknown): string[] => {
  const result = parseConditions(input);
  return result.ok ? [] : result.diagnostics.map(({ kind, where }) => `${kind} ${where}`);
};

/** 要件 7 章の範囲（金額は円に直したもの）: 場所、下の端、上の端、きざみ */
const RANGES: [where: string, min: number, max: number, step: number][] = [
  ['capital', 0, 10_000_000, 10_000],
  ['growth', 0, 500_000, 10_000],
  ['costRate', 50, 95, 1],
  ['receiptLag', 0, 2, 1],
  ['paymentLag', 0, 1, 1],
  ['advanceRate', 0, 50, 10],
  ['developmentMonths', 1, 6, 1],
  ['delay.deal', 1, 12, 1],
  ['delay.months', 1, 3, 1],
  ['loan.amount', 10_000, 3_000_000, 10_000],
  ['loan.borrowMonth', 1, 35, 1],
  ['loan.repayMonth', 2, 36, 1],
];
const withValue = (where: string, value: unknown): Json => {
  const [key = '', inner] = where.split('.');
  return conditions({ [key]: inner === undefined ? value : (key === 'delay' ? delay : loan)({ [inner]: value }) });
};

describe('読める条件（DEF-01）', () => {
  it('標準の値を読める。STANDARD も同じ値', () => {
    expect(parseConditions(conditions())).toEqual({ ok: true, conditions: conditions() });
    expect(STANDARD).toEqual(conditions());
  });

  it('借入のある条件を読める', () => {
    const json = conditions({ growth: 300_000, loan: { amount: 1_000_000, borrowMonth: 3, repayMonth: 12 } });
    expect(parseConditions(json)).toEqual({ ok: true, conditions: json });
  });

  it('遅れる代金のある条件を読める。借入とも、一緒に持てる（BIZ-13）', () => {
    for (const json of [conditions({ delay: delay({ deal: 6 }) }), conditions({ delay: delay({ deal: 12, months: 3 }), loan: loan() })]) expect(parseConditions(json)).toEqual({ ok: true, conditions: json });
  });

  it.each(RANGES)('%s は、%d から %d まで、%d きざみの値をすべて読める', (where, min, max, step) => {
    const refused: number[] = [];
    let count = 0;
    for (let value = min; value <= max; value += step) {
      count += 1;
      if (!parseConditions(withValue(where, value)).ok) refused.push(value);
    }
    expect(refused).toEqual([]);
    expect(count).toBe((max - min) / step + 1);
  });

  it('CONDITION_RANGES は、要件の範囲と同じ', () => {
    const { delay: late, loan: inner, ...outer } = CONDITION_RANGES;
    const all = [...Object.entries(outer), ...Object.entries(late).map(([key, range]) => [`delay.${key}`, range] as const), ...Object.entries(inner).map(([key, range]) => [`loan.${key}`, range] as const)];
    expect(all.map(([where, { min, max, step }]) => [where, min, max, step])).toEqual(RANGES);
  });

  it('-0 は 0 にそろえる', () => {
    const result = parseConditions(conditions({ growth: -0 }));
    expect(result.ok && Object.is(result.conditions.growth, 0)).toBe(true);
  });
});

describe('範囲ときざみ（DEF-01）', () => {
  it.each(RANGES)('%s は、範囲（%d〜%d）の 1 きざみ外を断る', (where, min, max, step) => {
    expect(faults(withValue(where, min - step))).toEqual([`range ${where}`]);
    expect(faults(withValue(where, max + step))).toEqual([`range ${where}`]);
  });

  it.each(RANGES)('%s は、きざみの間の値を断る（%d〜%d、きざみ %d）', (where, min, max, step) => {
    expect(faults(withValue(where, min + step / 2))).toEqual([`step ${where}`]);
    expect(faults(withValue(where, max - step / 4))).toEqual([`step ${where}`]);
  });

  it('範囲の外で、きざみにも合わない値は、range 1 件だけ', () => {
    expect(faults(conditions({ capital: -1 }))).toEqual(['range capital']);
    expect(faults(conditions({ costRate: 95.5 }))).toEqual(['range costRate']);
  });

  it('有限でない数を断る', () => {
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) expect(faults(conditions({ capital: value }))).toEqual(['range capital']);
    expect(faults(JSON.parse(JSON.stringify(conditions()).replace('"growth":0', '"growth":1e400')))).toEqual(['range growth']);
  });

  it('赤字の会社と、利益の無い会社は作れない（DEF-02）', () => {
    for (const costRate of [96, 100, 110]) expect(faults(conditions({ costRate }))).toEqual(['range costRate']);
  });
});

describe('誤りの種類（DEF-01、設計書 3.2 の表）', () => {
  it.each<[string, unknown, string[]]>([
    ['知らない項目', conditions({ salary: 1 }), ['unknown salary']],
    ['借入の中の知らない項目', conditions({ loan: loan({ rate: 2 }) }), ['unknown loan.rate']],
    ['"loan.amount" という名前の項目', conditions({ 'loan.amount': 1 }), ['unknown ["loan.amount"]']],
    ['借入の中の "a b" という名前の項目', conditions({ loan: loan({ 'a b': 1 }) }), ['unknown loan["a b"]']],
    ['"__proto__" という名前の項目', JSON.parse(JSON.stringify(conditions()).replace('{', '{"__proto__":{"capital":0},')), ['unknown __proto__']],
    ['項目が無い', without(conditions(), 'growth'), ['missing growth']],
    ['loan が無い', without(conditions(), 'loan'), ['missing loan']],
    ['delay が無い', without(conditions(), 'delay'), ['missing delay']],
    ['遅れの中の知らない項目', conditions({ delay: delay({ amount: 1 }) }), ['unknown delay.amount']],
    ['遅れの中の項目が無い', conditions({ delay: without(delay(), 'months') }), ['missing delay.months']],
    ['遅れの中の文字列の数', conditions({ delay: delay({ deal: '1' }) }), ['type delay.deal']],
    ['遅れの中の null', conditions({ delay: delay({ months: null }) }), ['type delay.months']],
    ['遅れの中の両方が 0', conditions({ delay: delay({ deal: 0, months: 0 }) }), ['range delay.deal', 'range delay.months']],
    ['delay が数', conditions({ delay: 1 }), ['type delay']],
    ['delay が配列', conditions({ delay: [1, 1] }), ['type delay']],
    ['借入の中の項目が無い', conditions({ loan: without(loan(), 'amount') }), ['missing loan.amount']],
    ['文字列の数', conditions({ capital: '2000000' }), ['type capital']],
    ['loan のほかの null', conditions({ growth: null }), ['type growth']],
    ['借入の中の null', conditions({ loan: loan({ borrowMonth: null }) }), ['type loan.borrowMonth']],
    ['loan が数', conditions({ loan: 0 }), ['type loan']],
    ['loan が配列', conditions({ loan: [] }), ['type loan']],
    ['固定した値と違う', conditions({ firstSales: 1_010_000 }), ['fixed firstSales']],
    ['固定した項目に、有限でない数', conditions({ firstSales: Number.POSITIVE_INFINITY }), ['fixed firstSales']],
    ['同じ月に借りて返す', conditions({ loan: loan({ borrowMonth: 5, repayMonth: 5 }) }), ['order loan.repayMonth']],
    ['返す月が先', conditions({ loan: loan({ borrowMonth: 12, repayMonth: 3 }) }), ['order loan.repayMonth']],
    ['月の順は、2 つの月に誤りが無いときだけ調べる', conditions({ loan: loan({ borrowMonth: 36, repayMonth: 2 }) }), ['range loan.borrowMonth']],
  ])('%s', (_, input, expected) => {
    expect(faults(input)).toEqual(expected);
  });

  it.each([[null], [undefined], [[]], [0], ['{}'], [true]])('全体がオブジェクトでなければ、1 件で終わる: %j', (input) => {
    expect(faults(input)).toEqual(['type ']);
  });

  it('受け継いだ項目は、読まずに、無いものとして扱う', () => {
    /** 読むと例外になる項目を、受け継いだ物 */
    const inheriting = (fields: Json): unknown => {
      const get = (): never => {
        throw new Error('受け継いだ項目を読んだ');
      };
      return Object.create(Object.defineProperties({}, Object.fromEntries(Object.keys(fields).map((key) => [key, { get }]))));
    };
    expect(faults(inheriting(conditions()))).toEqual(Object.keys(conditions()).map((key) => `missing ${key}`));
    expect(faults(conditions({ delay: inheriting(delay()) }))).toEqual(['missing delay.deal', 'missing delay.months']);
    expect(faults(conditions({ loan: inheriting(loan()) }))).toEqual(['missing loan.amount', 'missing loan.borrowMonth', 'missing loan.repayMonth']);
  });

  it('2 つ以上の誤りを、型に書いた順でまとめて返す。知らない項目は最後', () => {
    const input = { extra: 1, loan: { other: 1, repayMonth: 1, amount: 5 }, delay: { another: 1, months: 4 }, advanceRate: 15, costRate: '80', capital: 10_005_000 };
    expect(faults(input)).toEqual([
      'range capital',
      'missing firstSales',
      'missing growth',
      'type costRate',
      'missing receiptLag',
      'missing paymentLag',
      'step advanceRate',
      'missing developmentMonths',
      'missing delay.deal',
      'range delay.months',
      'range loan.amount',
      'missing loan.borrowMonth',
      'range loan.repayMonth',
      'unknown extra',
      'unknown delay.another',
      'unknown loan.other',
    ]);
  });

  it('知らない項目が 15 万個あっても、例外にせず、全部を知らせる', () => {
    const extra = Object.fromEntries(Array.from({ length: 150_000 }, (_, index) => [`x${index}`, 0]));
    expect(faults(conditions(extra))).toHaveLength(150_000);
    for (const inner of [{ delay: delay(extra) }, { loan: loan(extra) }]) expect(faults(conditions(inner))).toHaveLength(150_000);
  });
});

describe('返した値は変わらない（ENG-03）', () => {
  it('渡した値を後で書き換えても、条件は変わらない', () => {
    const [late, inner] = [delay(), loan()];
    const json = conditions({ delay: late, loan: inner });
    const result = parseConditions(json);
    late.deal = 5;
    inner.amount = 5;
    json.capital = 5;
    expect(result).toEqual({ ok: true, conditions: conditions({ delay: delay(), loan: loan() }) });
  });

  it('渡した値は凍結しない。返した条件・標準の値・範囲は、中まで凍結してある', () => {
    const [late, inner] = [delay(), loan()];
    const json = conditions({ delay: late, loan: inner });
    const result = parseConditions(json);
    expect([json, late, inner].some(Object.isFrozen)).toBe(false);
    if (!result.ok) throw new Error('読めるはずの条件');
    const { delay: kept, loan: own } = result.conditions;
    expect([result, result.conditions, kept, own, STANDARD, CONDITION_RANGES, CONDITION_RANGES.delay, CONDITION_RANGES.delay.deal, CONDITION_RANGES.loan, CONDITION_RANGES.loan.amount].every((each) => each !== null && Object.isFrozen(each))).toBe(true);
  });
});
