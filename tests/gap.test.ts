import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, dealOf, openSession, type Session, type State } from '../src/engine';
import { EXPERIMENTS } from '../src/samples';
import { FIRST_VIEW, SPANS, type View } from '../src/share/view';
import { man, TEXTS } from '../src/text';
import { hasWork, shownOf, termsAt, TERMS } from '../src/ui/model/equation';
import { FILLS, type GapFigure, gapFigure, spanFor } from '../src/ui/model/gap';
import { niceStep, ticksIn, widthOf } from '../src/ui/model/scale';
import { company, ENDS, endsWith, MAN, profitOf } from './helpers';

const TEXT = TEXTS.ja;

// すき間の図の形（UI-02・08・14、ACC-02、設計書 5.6・6.8）。残高から、別に求めたものと比べる

const GROWING = company({ growth: 30 * MAN });
/** 「開発が長い会社」と「長い開発で前金をもらう」。画面に出すまでは、条件を直に書く */
const [LONG, LONG_ADVANCE] = [company({ developmentMonths: 4 }), company({ developmentMonths: 4, advanceRate: 30 })];
/** 開発が 2〜6 か月の、範囲の端の会社。月数ごとに、違う所を選ぶ */
const LONGS = [2, 3, 4, 5, 6].flatMap((months) => endsWith(months).filter((_, index) => index % 5 === months % 5));
const SIZE = { width: 720, height: 560, fontSize: 12, isSmall: false };
const at = (conditions: Conditions, position: number, reached = position): Session => openSession(conditions, null, { position, reached });
const draw = (session: Session, view: Partial<View> = {}, size = SIZE): GapFigure => gapFigure(session, null, { ...FIRST_VIEW, ...view }, size, TEXT);
const positionOf = (conditions: Conditions, month: number, kind: string): number => {
  const found = createRun(conditions).records.findIndex((record) => record.month === month && record.kind === kind);
  if (found < 0) throw new Error(`記録がない: ${month} ${kind}`);
  return found;
};
/** その月の、最後の記録の位置 */
const lastOf = (records: readonly { readonly month: number }[], month: number): number => records.filter((record) => record.month <= month).length - 1;
/** 目盛り 2 つから求めた、高さと円の換算 */
function yenOf({ ticks }: GapFigure): (y: number) => number {
  const [a, b] = [ticks[0]!, ticks.at(-1)!];
  return (y) => a.value + ((y - a.y) / (b.y - a.y)) * (b.value - a.value);
}
type Fill = GapFigure['fills']['loan'][number];
const equityOf = ({ balances }: State): number => balances.capital + profitOf(balances);

describe('塗りの積み方（UI-02、ACC-02）', () => {
  it('実験と、範囲の端の組と、開発が 2〜6 か月の会社の、すべての記録で、積み終わった高さが現金、塗りの高さが残高、底が「現金 − 買掛金 − 前受金 − 借入金」になる', () => {
    for (const conditions of [...EXPERIMENTS.map((each) => each.conditions), ...ENDS, LONG, LONG_ADVANCE, ...LONGS]) {
      const { records } = createRun(conditions);
      const figure = draw(at(conditions, records.length - 1), { span: 36 });
      const yen = yenOf(figure);
      let largest = 0; // 1 円より小さい差は、図の計算の丸め。まとめて調べる
      const same = (y: number, expected: number): void => void (largest = Math.max(largest, Math.abs(yen(y) - expected)));
      expect(FILLS.map((key) => figure.fills[key].length)).toEqual(Array(5).fill(records.length));
      records.forEach(({ state }, index) => {
        const { cash, receivable, workInProgress, payable, advances, loan } = state.balances;
        const [owed, undelivered, borrowed, prepaid, unpaid] = FILLS.map((key) => figure.fills[key][index]!) as [Fill, Fill, Fill, Fill, Fill];
        const floor = cash - payable - advances - loan;
        same(owed.upper, equityOf(state));
        same(owed.lower, equityOf(state) - receivable);
        same(undelivered.upper, equityOf(state) - receivable);
        same(undelivered.lower, floor);
        same(undelivered.lower, equityOf(state) - receivable - workInProgress);
        same(borrowed.lower, floor);
        same(borrowed.upper, floor + loan);
        same(prepaid.lower, floor + loan);
        same(prepaid.upper, floor + loan + advances);
        same(unpaid.lower, floor + loan + advances);
        same(unpaid.upper, cash);
        same(figure.lines.cash[index]!.y, cash);
        same(figure.lines.equity[index]!.y, equityOf(state));
      });
      expect(largest).toBeLessThan(1);
      // 塗りの底も、縦軸に入る。図の下に切れない
      expect(Math.max(...FILLS.flatMap((key) => figure.fills[key].map(({ lower }) => lower)))).toBeLessThanOrEqual(figure.box.bottom + 0.01);
    }
  });

  it('開発が 2 か月以上の会社の納品では、底が、その注文の前金の分だけ上がり、前受金の塗りが同じだけ減る。前金が無ければ、底は動かない。現金の線は、どちらでも動かない（UI-14、6.8）', () => {
    const seen = { still: 0, up: 0 };
    let largest = 0;
    for (const conditions of [LONG, LONG_ADVANCE, ...LONGS]) {
      const { records } = createRun(conditions);
      const figure = draw(at(conditions, records.length - 1), { span: 36 });
      const yen = yenOf(figure);
      const heightOf = ({ upper, lower }: Fill): number => yen(upper) - yen(lower);
      const heightsAt = (index: number) => {
        const [receivable, work, advances] = [figure.fills.receivable[index]!, figure.fills.workInProgress[index]!, figure.fills.advances[index]!];
        return { floor: yen(work.lower), advances: heightOf(advances), receivable: heightOf(receivable), work: heightOf(work), cash: yen(figure.lines.cash[index]!.y) };
      };
      for (const { position, kind, deal } of records) {
        if (kind !== 'deliver') continue;
        const { advance, sales, cost } = dealOf(conditions, deal!);
        const [before, after] = [heightsAt(position - 1), heightsAt(position)];
        const moves = [['floor', advance], ['advances', -advance], ['receivable', sales - advance], ['work', -cost], ['cash', 0]] as const;
        for (const [key, moved] of moves) largest = Math.max(largest, Math.abs(after[key] - before[key] - moved));
        seen[advance === 0 ? 'still' : 'up'] += 1;
      }
    }
    expect(largest).toBeLessThan(1);
    expect([seen.still > 5000, seen.up > 5000]).toEqual([true, true]);
  });

  it('「開発が長い会社」の不足の所では、「元手＋利益」240 から、売掛金 200、作りかけ 120 と下がって −80。その上に買掛金 80 で、現金 0', () => {
    const figure = draw(at(LONG, 17));
    const yen = yenOf(figure);
    expect(FILLS.map((key) => [key, ...[figure.fills[key][17]!.upper, figure.fills[key][17]!.lower].map((y) => Math.round(yen(y)) / MAN + 0)])).toEqual([['receivable', 240, 40], ['workInProgress', 40, -80], ['loan', -80, -80], ['advances', -80, -80], ['payable', 0, -80]]);
  });

  it('開発が 1 か月の会社では、作りかけの塗りに、高さが無い（UI-14）', () => {
    for (const conditions of [...EXPERIMENTS.map((each) => each.conditions).filter(({ developmentMonths }) => developmentMonths === 1), ...ENDS.filter((_, index) => index % 7 === 0)]) expect(draw(at(conditions, createRun(conditions).records.length - 1), { span: 36 }).fills.workInProgress.every(({ upper, lower }) => upper === lower)).toBe(true);
  });

  it('「伸びる会社」の 3 か月目は、納品の直後に −112 まで出て、入金の後は −12。0 より下に出るのは、底がマイナスのときだけ', () => {
    const figure = draw(at(GROWING, 10));
    const yen = yenOf(figure);
    const floorAt = (kind: string): number => Math.round(yen(figure.fills.receivable[positionOf(GROWING, 3, kind)]!.lower) / MAN);
    expect([floorAt('order'), floorAt('deliver'), floorAt('receive')]).toEqual([16, -112, -12]);
    expect(figure.fills.receivable.filter(({ lower }) => lower > figure.zero + 0.01).length).toBe(3); // 納品、入金、不足
  });
});

describe('横の位置と範囲（AD-15〜17）', () => {
  it('階段の線は、次の取引の場所まで続き、すき間が無い。同じ取引は、どの月でも、月の中の同じ所に来る', () => {
    const figure = draw(at(GROWING, 20), { span: 12 });
    const { cash } = figure.lines;
    expect(cash).toHaveLength(21);
    expect(cash.slice(1).every(({ from }, index) => from === cash[index]!.to)).toBe(true);
    const month = figure.monthLines[1]! - figure.monthLines[0]!;
    const deliveries = [1, 2, 3, 4].map((each) => cash[positionOf(GROWING, each, 'deliver')]!.from - figure.box.left - (each - 1) * month);
    for (const offset of deliveries) expect(offset).toBeCloseTo((month * 9) / 24, 6);
  });

  it('最後の取引の値は、36 か月目の終わりまで続く', () => {
    const last = createRun(GROWING).records.length - 1;
    const figure = draw(at(GROWING, last), { span: 36 });
    expect([figure.lines.cash.at(-1)!.to, figure.now.to, figure.veil]).toEqual([figure.box.right, figure.box.right, null]);
  });

  it('いまの月が入らなければ、入るいちばん小さい範囲になる。戻れば、選んだ範囲に戻る', () => {
    expect([1, 6, 7, 12, 13, 24, 25, 36].map((month) => spanFor(6, month))).toEqual([6, 6, 12, 12, 24, 24, 36, 36]);
    expect(SPANS.map((span) => spanFor(span, 0))).toEqual([6, 12, 24, 36]);
  });

  it.each([6, 12, 24])('%d か月目から次の月へ進んで戻ると、範囲と目盛りが元に戻る', (month) => {
    const { records } = createRun(GROWING);
    const [end, next] = [lastOf(records, month), records.findIndex((record) => record.month === month + 1)];
    const axes = ({ box, ticks, months, zero }: GapFigure): unknown => ({ box, ticks, months, zero });
    const [before, wider, back] = [draw(at(GROWING, end)), draw(at(GROWING, next)), draw(at(GROWING, end, next))];
    expect(axes(back)).toEqual(axes(before));
    expect(axes(wider)).not.toEqual(axes(before));
  });

  it('範囲が同じ間は、進めても、縦の目盛りと、描いた所が動かない', () => {
    const { records } = createRun(GROWING);
    const last = lastOf(records, 12);
    const whole = draw(at(GROWING, last), { span: 12 });
    for (let position = 0; position < last; position += 1) {
      const figure = draw(at(GROWING, position), { span: 12 });
      expect([figure.box, figure.ticks, figure.zero, figure.monthLines]).toEqual([whole.box, whole.ticks, whole.zero, whole.monthLines]);
      expect(figure.lines.cash).toEqual(whole.lines.cash.slice(0, position + 1));
      for (const key of FILLS) expect(figure.fills[key]).toEqual(whole.fills[key].slice(0, position + 1));
    }
  });

  it('戻っても、着いたことのある所の塗りは残り、いまより先を薄くする', () => {
    const [figure, whole] = [draw(at(GROWING, 4, 10)), draw(at(GROWING, 10))];
    expect([figure.fills, figure.lines, whole.veil]).toEqual([whole.fills, whole.lines, null]);
    expect(figure.veil).toEqual({ from: figure.now.to, to: figure.box.right });
  });
});

describe('先も見せる（UI-08）', () => {
  it('着いた所から次の不足まで、2 本の線だけ。不足で止まっている間と、切ったときは、描かない', () => {
    const [start, shortage] = [draw(at(GROWING, 0)), positionOf(GROWING, 3, 'shortage')];
    expect([start.ahead.cash.length, start.ahead.equity.length]).toEqual([shortage + 1, shortage + 1]);
    expect(start.lines.cash).toHaveLength(1);
    expect(start.shortages.map(({ position, when }) => [position, when])).toEqual([[shortage, 'ahead']]);
    for (const none of [draw(at(GROWING, shortage)), draw(at(GROWING, 0), { isAhead: false })]) expect([none.ahead.cash, none.ahead.equity]).toEqual([[], []]);
    expect(draw(at(GROWING, 0), { isAhead: false }).shortages).toEqual([]);
  });

  it('足した後は、着いた所から、その次の不足まで。もう不足が無ければ、範囲の終わりまで', () => {
    const added = draw(at(GROWING, positionOf(GROWING, 3, 'top-up')));
    expect(added.shortages.map(({ when }) => when)).toEqual(['past', 'ahead']);
    expect(added.ahead.cash.at(-1)!.from).toBe(added.shortages[1]!.x);
    const flat = draw(at(company(), 0));
    expect([flat.ahead.cash.at(-1)!.to, flat.shortages]).toEqual([flat.box.right, []]);
  });
});

describe('不足と、足した元手の印（UI-02、BIZ-06）', () => {
  it('着いたことのあるすべての不足に印がある。棒の長さは、塗りの底でなく、足りない額', () => {
    let longer = 0; // 塗りの底が、足りない額より深い不足（ほかの借入金や前受金も残っている）
    for (const conditions of [GROWING, company({ capital: 0, growth: 50 * MAN, costRate: 95 }), company({ growth: 50 * MAN, costRate: 95, advanceRate: 20, loan: { amount: 100 * MAN, borrowMonth: 2, repayMonth: 30 } })]) {
      const { records } = createRun(conditions);
      const figure = draw(at(conditions, records.length - 1), { span: 36 });
      const yen = yenOf(figure);
      const expected = records.filter(({ kind }) => kind === 'shortage');
      expect(figure.shortages.map(({ position }) => position)).toEqual(expected.map(({ position }) => position));
      figure.shortages.forEach(({ bar, y }, index) => {
        const { short, cash } = expected[index]!.shortage!;
        if (yen(figure.fills.receivable[expected[index]!.position]!.lower) < -short - 1) longer += 1;
        expect([yen(bar.from), yen(bar.to), yen(y)].map((value) => Math.round(value) + 0)).toEqual([0, -short, cash]);
      });
      const added = records.filter(({ kind }) => kind === 'top-up');
      expect(figure.topUps.map(({ from, to }) => Math.round(yen(to) - yen(from)))).toEqual(added.map(({ amount }) => amount));
      expect(figure.topUps.map(({ to }) => Math.round(yen(to)))).toEqual(added.map(({ state }) => equityOf(state)));
    }
    expect(longer).toBeGreaterThan(5);
  });

  it('範囲の外の不足と、まだ着いていない「足した元手」は、描かない', () => {
    const last = createRun(GROWING).records.length - 1;
    const back = draw(at(GROWING, 0, last));
    expect(back.shortages.map(({ when }) => when)).toEqual(['past', 'past', 'past', 'past']); // 3〜6 か月目。7 か月目は範囲の外
    expect(draw(at(GROWING, 10)).topUps).toEqual([]);
  });
});

describe('図に書く数（UI-02・06）', () => {
  const texts = (figure: GapFigure): readonly string[] => figure.labels.map(({ text }) => text);

  it('いまの 3 つの数を書く。足りない額は、いまの記録が不足のときだけ', () => {
    expect(texts(draw(at(GROWING, 10)))).toEqual(['現金 116', '✕ 12 足りない', '元手＋利益 278', 'すき間 162']);
    expect(texts(draw(at(GROWING, 9)))).toEqual(['現金 116', '元手＋利益 278', 'すき間 162']);
    expect(texts(draw(at(GROWING, 0)))).toEqual(['現金 200', '元手＋利益 200']); // 近ければ、すき間は省く
  });

  it('どの大きさの図の、どの記録でも、字どうしも、字と ✕ も重ならず、図からはみ出さない。現金と足りない額は、いつも書く', () => {
    const sizes = [[975, 769], [637, 291], [414, 236], [342, 523], [348, 187], [247, 173], [282, 237]].map(([width, height]) => ({ width: width!, height: height!, fontSize: 12, isSmall: false }));
    const wide = company({ capital: 163 * MAN, growth: 50 * MAN, costRate: 95 });
    const lost = new Map<string, number>();
    for (const conditions of [GROWING, company(), wide, company({ capital: 1000 * MAN, growth: 50 * MAN, costRate: 95, advanceRate: 50, paymentLag: 1, loan: { amount: 300 * MAN, borrowMonth: 1, repayMonth: 36 } })]) {
      const { records } = createRun(conditions);
      for (const size of sizes)
        for (const reached of [null, records.length - 1])
          for (let position = 0; position < records.length; position += 1) {
            const figure = draw(at(conditions, position, reached ?? position), {}, size);
            const boxes = figure.labels.map(({ x, y, anchor, text }) => {
              const width = widthOf(text, 12);
              return { left: anchor === 'end' ? x - width : x, right: anchor === 'end' ? x : x + width, top: y - 10, bottom: y + 3 };
            });
            const marks = figure.shortages.map(({ x, y, arm }) => ({ left: x - arm, right: x + arm, top: y - arm, bottom: y + arm }));
            const hits = (a: (typeof boxes)[number], b: (typeof boxes)[number]): boolean => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
            const where = `${size.width}×${size.height} ${position}/${reached} ${figure.labels.map(({ text }) => text).join('、')}`;
            expect(boxes.some((box, index) => marks.some((mark) => hits(box, mark)) || boxes.slice(index + 1).some((other) => hits(box, other))), `重なる ${where}`).toBe(false);
            expect(boxes.every(({ left, right, top, bottom }) => left >= 0 && right <= size.width && top >= 0 && bottom <= size.height), `はみ出す ${where}`).toBe(true);
            const { kind, shortage, state } = records[position]!;
            expect(figure.labels.find(({ key }) => key === 'cash')?.text, where).toBe(`現金 ${man(state.balances.cash)}`);
            expect(figure.labels.find(({ key }) => key === 'short')?.text.includes(man(shortage?.short ?? 0)) ?? false, where).toBe(kind === 'shortage');
            if (!figure.labels.some(({ key }) => key === 'equity')) lost.set(`${size.width}×${size.height}`, (lost.get(`${size.width}×${size.height}`) ?? 0) + 1);
          }
    }
    expect([...lost]).toEqual([]);
  });

  it('文字を大きくし、額が大きいときも、数の字は図からはみ出さず、現金をいつも書く。入らない字は、数だけにするか、省く（5.6）', () => {
    const rich = [company({ capital: 1000 * MAN, growth: 49 * MAN, costRate: 51, advanceRate: 30 }), company({ capital: 1000 * MAN, growth: 50 * MAN, costRate: 95 }), GROWING];
    const [seen, over] = [{ inside: 0, brief: 0, briefShort: 0, noArrow: 0 }, [] as string[]];
    for (const language of ['ja', 'en'] as const)
      for (const fontSize of [12, 16.8]) // 図の字の、いちばん小さい大きさと大きい大きさ（use-size.ts）
        for (const width of [247, 342]) // スマートフォンの窓の図の幅。247 は、幅 320 で文字 200% のとき
          for (const span of [6, 36] as const)
            for (const conditions of rich) {
              const { records } = createRun(conditions);
              for (let position = 0; position < records.length; position += 1) {
                const figure = gapFigure(at(conditions, position), null, { ...FIRST_VIEW, span }, { width, height: 300, fontSize, isSmall: false }, TEXTS[language]);
                const where = `${language} ${fontSize} ${width} ${span} ${position}`;
                const { state: { balances }, shortage } = records[position]!;
              const { cash, capital } = balances;
              const words = TEXTS[language].gap;
              const { box, now } = figure;
                const written = figure.labels.find(({ key }) => key === 'cash');
                if (written?.text !== `${words.cash} ${man(cash)}`) over.push(`現金が無い ${where}`);
              const isLeft = written?.anchor === 'end';
              const room = isLeft ? now.at - box.left : box.right - now.to; // 字を書く側の空き。左は、縦の線から測る
              const isWide = widthOf(`${words.gap} ${man(capital + profitOf(balances) - cash)}`, fontSize) + 24 > room; // 帯との間の 8、矢印の 12、外の 4
              if (isWide && figure.arrow !== null) over.push(`すき間の数が入らないのに、矢印がある ${where}`);
              if (isWide) seen.noArrow += 1;
                for (const { key, x, anchor, text } of figure.labels) {
                  const [left, right] = anchor === 'end' ? [x - widthOf(text, fontSize), x] : [x, x + widthOf(text, fontSize)];
                  if (left < box.left - 0.01 || right > box.right + 0.01) over.push(`${key} ${where}`);
                  if (key === 'gap' && (isLeft ? right > now.at - 19.99 : left < now.to + 19.99)) over.push(`すき間の数が、矢印に掛かる ${where}`);
                  if (key === 'cash' && (anchor === 'end' ? x > figure.now.at - 8 : x < figure.now.to + 8)) seen.inside += 1;
                  // 書く側に入る字は、全部書く。入らないときだけ、数にする
                  const full = key === 'equity' ? `${words.equity} ` : key === 'short' ? `✕ ${words.short(man(shortage!.short))}` : null;
                  if (full === null) continue;
                  const whole = key === 'equity' ? `${full}${text.split(' ').at(-1)}` : full;
                  if ((text === whole) !== widthOf(whole, fontSize) + 12 <= room) over.push(`${key} の書き方 ${where}`);
                  if (text !== whole) seen[key === 'equity' ? 'brief' : 'briefShort'] += 1;
                }
              }
            }
    expect(over).toEqual([]);
    expect(Object.entries(seen).filter(([, count]) => count === 0)).toEqual([]); // 寄せる所、数だけにする所、すき間の数を省く所も、調べている
  });

  it('左下の単位は、どちらの言語でも、いちばん左の月の数に重ならず、図からはみ出さない。縦軸の数より広いときだけ、字を小さくする', () => {
    const narrow = company({ capital: 20 * MAN, growth: 0 }); // 縦軸の数が 2 桁で、左の余白がいちばん狭い
    const seen = { ja: [] as number[], en: [] as number[] };
    for (const language of ['ja', 'en'] as const) {
      const text = TEXTS[language];
      for (const conditions of [narrow, company(), GROWING, company({ capital: 1000 * MAN, growth: 50 * MAN })])
        for (const [width, height] of [[975, 769], [637, 291], [414, 236], [342, 523], [348, 187], [247, 173]] as const)
          for (const span of SPANS) {
            const { unit, months, box, ticks } = gapFigure(at(conditions, 5), null, { ...FIRST_VIEW, span }, { width, height, fontSize: 12, isSmall: false }, text);
            const end = unit.x + widthOf(text.unit, unit.fontSize);
            const first = months[0]!;
            const where = `${language} ${width}×${height} ${span}`;
            expect(end, where).toBeLessThanOrEqual(box.left);
            expect(end, where).toBeLessThan(first.x - widthOf(String(first.month), 12) / 2);
            expect(unit.fontSize < 12, where).toBe(widthOf(text.unit, 12) > Math.max(...ticks.map(({ value }) => widthOf(man(value), 12))) + 6);
            seen[language].push(unit.fontSize);
          }
    }
    expect([Math.min(...seen.ja), Math.min(...seen.en)]).toEqual([12, 12 * 0.85]);
  });

  it('縦軸の数は、図の下の端に近ければ書かない。0 は、いつもある', () => {
    const figure = draw(at(GROWING, 0), {}, { width: 247, height: 173, fontSize: 12, isSmall: false });
    expect(figure.ticks.some(({ value }) => value === 0)).toBe(true);
    for (const { y, text } of figure.ticks) expect(text !== null).toBe(y < figure.box.bottom - 5.4);
  });
});

describe('目盛り（設計書 5.6）', () => {
  it('間隔は、1・2・5 と 10 の累乗。数は、頼んだ数のあたりに収まる', () => {
    expect([niceStep(100, 5), niceStep(1000, 3), niceStep(7, 7), niceStep(2_900_000, 10), niceStep(99, 1)]).toEqual([20, 500, 1, 500_000, 100]);
    expect(ticksIn(-250, 460, 100)).toEqual([-200, -100, 0, 100, 200, 300, 400]);
    expect(ticksIn(-5, 5, 10).every((value) => Object.is(value, 0))).toBe(true);
  });
});

describe('式の欄（ACC-02、UI-09）', () => {
  it('すべての記録で、8 つの額が式に合い、動いた額が、前の記録との差と同じ', () => {
    for (const conditions of [...EXPERIMENTS.map((each) => each.conditions), ...ENDS.filter((_, index) => index % 5 === 0), LONG, LONG_ADVANCE, ...LONGS]) {
      const session = openSession(conditions);
      let before = [0, 0, 0, 0, 0, 0, 0, 0];
      session.run.records.forEach((_, position) => {
        const terms = termsAt({ ...session, position });
        const amounts = terms.map(({ amount }) => amount) as [number, number, number, number, number, number, number, number];
        const [cash, capital, profit, receivable, workInProgress, payable, advances, loan] = amounts;
        expect(cash).toBe(capital + profit - receivable - workInProgress + payable + advances + loan);
        expect(terms.map(({ change }) => change)).toEqual(amounts.map((amount, index) => amount - before[index]!));
        before = amounts;
      });
    }
  });

  it('「伸びる会社」の不足の所では、116 ＝ 200 ＋ 78 − 290 ＋ 128', () => {
    expect(termsAt(at(GROWING, 10)).map(({ key, amount }) => [key, amount / MAN])).toEqual([['cash', 116], ['capital', 200], ['profit', 78], ['receivable', 290], ['workInProgress', 0], ['payable', 128], ['advances', 0], ['loan', 0]]);
  });

  it('「開発が長い会社」の不足の所では、0 ＝ 200 ＋ 40 − 200 − 120 ＋ 80', () => {
    expect(termsAt(at(LONG, 17)).map(({ key, amount }) => [key, amount / MAN])).toEqual([['cash', 0], ['capital', 200], ['profit', 40], ['receivable', 200], ['workInProgress', 120], ['payable', 80], ['advances', 0], ['loan', 0]]);
  });

  it('作りかけは、いまの会社か、比べている「前」の開発が 2 か月以上のときだけ出す（UI-14、AD-27）', () => {
    const [flat, long] = [createRun(company()), createRun(company({ developmentMonths: 2 }))];
    expect([hasWork(flat, null), hasWork(flat, flat), hasWork(long, null), hasWork(long, flat), hasWork(flat, long), hasWork(long, long)]).toEqual([false, false, true, true, true, true]);
    expect([shownOf(TERMS, true), shownOf(TERMS, false), shownOf(FILLS, false)]).toEqual([TERMS, ['cash', 'capital', 'profit', 'receivable', 'payable', 'advances', 'loan'], ['receivable', 'loan', 'advances', 'payable']]);
  });
});
