import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, divergenceOf } from '../src/engine';
import { explain } from '../src/explain';
import { EXPERIMENTS } from '../src/samples';
import { man, TEXTS } from '../src/text';
import { company, MAN, profitOf } from './helpers';
import { amounts, FLAT, GROWING, LANGUAGES, LOAN, positionOf, told } from './stories';

// 「前」と分かれた所の、解説の段落（CMP-04・06、設計書 5.10・6.9）

describe('分かれ目の段落（CMP-04・06、設計書 5.10）', () => {
  /** 分かれ目へ移った所の、分かれ目の段落 */
  const splitAt = (after: Conditions, before: Conditions, what: 'cash' | 'profit'): readonly string[] => {
    const [run, other] = [createRun(after), createRun(before)];
    const { position } = divergenceOf(run, other, what)!;
    const word = { cash: ['現金が「前」と', 'Cash splits', '初めの元手が', 'The starting capital'], profit: ['利益が「前」と', 'Profit splits'] }[what];
    return LANGUAGES.map((language) => {
      const { paragraphs } = told(explain(run, position, other), language);
      const index = paragraphs.findIndex((each) => word.some((start) => each.startsWith(start)));
      expect(index, '1 段落目のすぐ次か、利益の分かれ目の次').toBeGreaterThan(0);
      return paragraphs[index]!;
    });
  };

  it('どちらにもある取引。伸びる会社の、利益と現金（EXP-03）', () => {
    expect(splitAt(GROWING, FLAT, 'profit')).toEqual(['利益が「前」と分かれた（前 40、後 46）。納品で増えた利益が違う（前 20、後 26）。', 'Profit splits from “before” here (before 40, after 46). The profit added at this step (delivery) differs (before 20, after 26).']);
    expect(splitAt(GROWING, FLAT, 'cash')).toEqual(['現金が「前」と分かれた（前 40、後 16）。原価の支払いで動いた額が違う（前 80、後 104）。利益は多い（前 40、後 46）のに、払う額も多いので、現金は少ない。', 'Cash splits from “before” here (before 40, after 16). The amount moved at this step (cost payment) differs (before 80, after 104). Profit is higher (before 40, after 46), but the payment is larger too, so cash is lower.']);
  });

  it('片方だけにある取引と、始まり。伸びと原価の割合が同じなら「ずっと同じ」', () => {
    expect(splitAt(company({ growth: 30 * MAN, loan: LOAN }), GROWING, 'cash')).toEqual([expect.stringMatching(/^現金が「前」と分かれた（前 116、後 216）。「後」だけに、借入があった。利益は、ずっと同じ。$/), 'Cash splits from “before” here (before 116, after 216). Only “after” had this: borrowing. Profit is the same all the way.']);
    expect(splitAt(company({ growth: 30 * MAN, paymentLag: 1 }), GROWING, 'cash')).toEqual(['現金が「前」と分かれた（前 120、後 200）。「前」だけに、原価の支払いがあった。利益は、ずっと同じ。', 'Cash splits from “before” here (before 120, after 200). Only “before” had this: cost payment. Profit is the same all the way.']);
    expect(splitAt(company({ capital: 100 * MAN }), FLAT, 'cash')).toEqual(['初めの元手が「前」と違う（前 200、後 100）。利益は、ずっと同じ。', 'The starting capital differs from “before” (before 200, after 100). Profit is the same all the way.']);
    expect(splitAt(company({ capital: 100 * MAN, growth: 30 * MAN }), FLAT, 'cash')).toEqual(['初めの元手が「前」と違う（前 200、後 100）。', 'The starting capital differs from “before” (before 200, after 100).']); // 始まりで、「ここまで同じ」や「決められない」とは書かない
  });

  it('「ここまで同じ」。元手 70 で、伸び 0 と、伸び 30・前金 10% では、利益はこの後で分かれる（CMP-06）', () => {
    const [ja, en] = splitAt(company({ capital: 70 * MAN, growth: 30 * MAN, advanceRate: 10 }), company({ capital: 70 * MAN }), 'cash');
    expect([ja, en]).toEqual([expect.stringMatching(/利益は、ここまで同じ。どの条件のせいかは、ここでは決められない。$/), expect.stringMatching(/Profit is the same so far\. This alone cannot tell which condition is the cause\.$/)]);
  });

  it('利益が前に分かれて、いまちょうど同じなら、「ここまで同じ」と書かない。前後を逆にしても同じ（CMP-04）', () => {
    const pair = [company({ costRate: 78, paymentLag: 1 }), company({ growth: 20 * MAN, paymentLag: 1 })] as const;
    for (const [before, after] of [pair, [pair[1], pair[0]] as const]) {
      const [run, other] = [createRun(after), createRun(before)];
      expect((['profit', 'cash'] as const).map((what) => divergenceOf(run, other, what)).map((each) => [each!.month, each!.kind])).toEqual([[1, 'deliver'], [2, 'pay-cost']]);
      expect([run, other].map(({ records }) => records.filter(({ month, kind }) => month <= 2 && kind === 'deliver').map(({ state }) => profitOf(state.balances) / MAN)).map(String).sort()).toEqual(['20,44', '22,44']);
      const [ja, en] = splitAt(after, before, 'cash');
      expect([ja, en]).toEqual([expect.stringMatching(/。いまの利益の累計は、同じ。どの条件のせいかは、ここでは決められない。$/), expect.stringMatching(/ Total profit is the same now\. This alone cannot tell/)]);
      expect(ja + en!).not.toMatch(/ここまで同じ|so far/);
    }
  });

  /** 分かれ目が、いろいろな形で出る組 */
  const COMPARED = [FLAT, GROWING, ...EXPERIMENTS.map(({ conditions }) => conditions), ...[{ costRate: 95 }, { costRate: 50, growth: 50 * MAN }, { capital: 70 * MAN }, { capital: 70 * MAN, growth: 30 * MAN, advanceRate: 10 }, { receiptLag: 0, paymentLag: 1 }, { receiptLag: 1, advanceRate: 50, costRate: 60 }, { loan: LOAN }, { loan: { ...LOAN, amount: 50 * MAN }, costRate: 81 }, { capital: 1000 * MAN, growth: 5 * MAN, paymentLag: 1 }, { costRate: 78, paymentLag: 1 }, { growth: 20 * MAN, paymentLag: 1 }, { developmentMonths: 4 }, { developmentMonths: 3, paymentLag: 1 }, { developmentMonths: 6, growth: 20 * MAN, advanceRate: 30 }, { developmentMonths: 2, receiptLag: 0, costRate: 60 }, { delay: { deal: 1, months: 1 } }, { delay: { deal: 6, months: 1 } }, { capital: 400 * MAN, growth: 20 * MAN, advanceRate: 30, delay: { deal: 1, months: 3 } }].map(company)];

  it('どの組でも、書いた額が、その取引の動きと合う。書くのは、起きたことだけ', () => {
    const [forms, comparisons] = [new Set<string>(), new Set<string>()];
    const unsure = [TEXTS.ja.story.unsure, TEXTS.en.story.unsure];
    for (const after of COMPARED)
      for (const before of COMPARED) {
        const [run, other] = [createRun(after), createRun(before)];
        const monthly = [run, other].map(({ records }) => Array.from({ length: 36 }, (_, index) => profitOf(records.filter(({ month }) => month === index + 1).at(-1)!.state.balances)));
        const isAlwaysSame = monthly[0]!.join() === monthly[1]!.join();
        const differing = (Object.keys(after) as (keyof Conditions)[]).filter((key) => JSON.stringify(after[key]) !== JSON.stringify(before[key])).length;
        const stories = run.records.map((_, position) => explain(run, position, other));
        for (const what of ['profit', 'cash'] as const) {
          const divergence = divergenceOf(run, other, what);
          expect(stories.flatMap((story, position) => (story.splits.some((split) => split.what === what) ? [position] : []))).toEqual(divergence === null ? [] : [divergence.position]);
          if (divergence === null) continue;
          const { position, who, kind } = divergence;
          const split = stories[position]!.splits.find((each) => each.what === what)!;
          forms.add(kind === 'start' ? 'start' : who);
          // 代金が片方だけに入った所（8.9）。入ったほうの額は、そこでの入金の記録と同じ
          const [mine, theirs] = [run, other].map(({ records }) => records.find((record) => record.month === divergence.month && record.kind === 'receive')?.amount ?? 0);
          const isOneIn = what === 'cash' && who === 'both' && (kind === 'late' || kind === 'receive') && (mine === 0 || theirs === 0);
          expect(split.received).toEqual(isOneIn ? { who: mine === 0 ? 'before' : 'after', amount: mine! + theirs!, hasAdvance: after.advanceRate > 0 } : null);
          if (isOneIn) forms.add('received');
          /** 分かれる前の、2 つに共通の値 */
          const common = amounts(run.records[who === 'before' ? position : position - 1])[what === 'profit' ? 0 : 1];
          const sign = kind === 'pay-cost' || kind === 'repay' ? -1 : 1;
          if (kind === 'start') expect([split.before, split.after, split.moved]).toEqual([before.capital, after.capital, null]);
          else if (who === 'both') expect([common + sign * split.moved!.before, common + sign * split.moved!.after]).toEqual([split.before, split.after]);
          else expect([split.moved, who === 'after' ? split.before : split.after]).toEqual([null, common]);

          // 利益の比べ方は、現金の分かれ目にだけ添える
          const earned = other.records.filter(({ month, kind: each }) => each === 'deliver' && (month < divergence.month || (month === divergence.month && kind !== 'advance'))).at(-1); // 前金が入るのは、その月の納品の前
          const profits = { before: amounts(earned)[0], after: amounts(run.records[position])[0] };
          if (what === 'profit') expect(split.profit).toBeNull();
          else if (isAlwaysSame) expect(split.profit).toBe('always');
          else if (kind === 'start') expect(split.profit).toBeNull();
          else if (split.profit === 'so-far' || split.profit === 'now') {
            expect(profits.before).toBe(profits.after);
            // 「ここまで同じ」は、それまでのどの納品の後でも、同じときだけ
            const [mine, theirs] = monthly.map((all) => all.slice(0, kind === 'advance' ? divergence.month - 1 : divergence.month).join());
            expect(split.profit).toBe(mine === theirs ? 'so-far' : 'now');
          }
          else if (split.profit !== null) {
            expect(split.profit).toEqual({ kind: 'more', ...profits });
            expect([kind, who, split.after < split.before, profits.after > profits.before]).toEqual(['pay-cost', 'both', true, true]); // 「後」が払って、現金を減らしている
          } else expect(profits.before).not.toBe(profits.after);
          if (what === 'cash') comparisons.add(typeof split.profit === 'string' ? split.profit : split.profit === null ? 'none' : split.profit.kind);
        }
        for (const { story, language } of stories.flatMap((each) => (each.splits.length === 0 ? [] : LANGUAGES.map((name) => ({ story: each, language: name }))))) {
          const { paragraphs } = told(story, language);
          const plain = told({ ...story, splits: [], hasManyDifferences: false }, language).paragraphs;
          expect([paragraphs[0], ...paragraphs.slice(1 + story.splits.length)]).toEqual(plain); // 1 段落目のすぐ次に入る
          const added = paragraphs.slice(1, 1 + story.splits.length).join('\n');
          for (const { before: a, after: b } of story.splits) expect(added).toContain(language === 'ja' ? `（前 ${man(a)}、後 ${man(b)}）` : `(before ${man(a)}, after ${man(b)})`);
          expect(added.split(unsure[LANGUAGES.indexOf(language)]!).length - 1).toBe(differing > 1 && story.month > 0 ? 1 : 0); // CMP-06。2 つの分かれ目が重なっても 1 回
        }
      }
    expect([forms, comparisons]).toEqual([new Set(['start', 'both', 'after', 'before', 'received']), new Set(['always', 'so-far', 'now', 'more', 'none'])]);
  });

  it('同じ所へ移る 2 つの分かれ目は、利益、現金の順に、続けて書く', () => {
    const [run, other] = [createRun(company({ costRate: 70, paymentLag: 1 })), createRun(FLAT)];
    const { splits, scene } = explain(run, positionOf(run, 1, 'deliver'), other);
    expect([scene.kind, splits.map(({ what, who, kind }) => [what, who, kind])]).toEqual(['deliver', [['profit', 'both', 'deliver'], ['cash', 'before', 'pay-cost']]]);
  });

  it('題と本文は、比べているかどうかで変わらない（AD-19）', () => {
    const run = createRun(GROWING);
    for (const position of run.records.keys()) {
      const [alone, compared] = [null, createRun(FLAT)].map((before) => explain(run, position, before));
      expect({ ...compared, splits: [], hasManyDifferences: false, turn: null }).toEqual(alone);
    }
  });
});
