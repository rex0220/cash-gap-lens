// 製品の画面の並びを、窓 39 通りで調べる（設計書 5.5・5.15）。見本を調べる check-layout.mjs から写して直した。
// 使い方: npm run build && npx vite preview --port 4531 --strictPort --host 127.0.0.1 を動かしておき、
//   node prototypes/phase1/check-screen.mjs [何組目] [組の数] [文字の大きさ %]
// 場面ごとに 1 回だけ操作して、その状態のまま、見え方（大きく見る図と値の欄の組。どの図とどの欄も 1 度は出る）と、窓の大きさを変える。共有 URL の知らせが出ている 3 つの場面と、「眺める」の並び、窓の幅が小数になるときの並びも調べる。求める値は、エンジンの記録から別に作る。解説の題だけは、題に要る事実を別に作って比べ、全部の文字は製品の文を使って、見えるかを調べる。
// LANGUAGE=en で、英語の画面を調べる（省くと日本語）。ONLY="1366x768 390x844" で、その窓だけを調べる。TOUCH=1 で、指で使う機械として開く。
// 知らせの場面では、図・小さい図・値の欄が、同じ幅と見え方の、いちばん低い約束の窓での、知らせの無いときの高さより低くならないかも調べる（5.14）。1 つでも見つかるか、見た数が足りないと、終わりの番号が 1 になる
// 道具そのものを確かめるには、BREAK に、並びを崩す CSS を書く（例: BREAK='[data-part=outcome]{visibility:hidden}'）
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { launch } from './chrome.mjs';
registerHooks({ resolve: (name, context, next) => next(name.startsWith('.') && !/\.\w+$/.test(name) ? [`${name}.ts`, `${name}/index.ts`].find((each) => existsSync(new URL(each, context.parentURL))) ?? name : name, context) }); // src/ は、拡張子を省いて書いてある
const { createRun, growthLimit, STANDARD } = await import('../../src/engine/index.ts');
const { man, TEXTS } = await import('../../src/text/index.ts');
const L = process.env.LANGUAGE ?? 'ja', T = TEXTS[L]; if (!T) throw new Error(`言語が無い: ${L}`);
/** 解説の題（月、取引、相手、額、動いたもの）。製品の explain と tellStory を使わず、記録から作る。`paid` は、どの支払いの不足か */
const titleOf = {
  ja: ({ month, kind, deal, shortage }, { advanceRate }, paid) => (month === 0 ? '始まり・' : `${month} か月目・`) + { start: '会社を始めた', order: '注文を受けた', advance: '前金が入った。現金だけが増えた', deliver: '納品した。利益だけが増えた', receive: `${deal === month ? 'この月' : `${deal} か月目`}の代金${advanceRate > 0 ? 'の残り' : ''}が入った。現金だけが増えた`, borrow: '借りた。現金だけが増えた', 'pay-cost': '原価を払った。現金だけが減った', repay: '借りたお金を返した。現金だけが減った', shortage: `現金が ${man(shortage?.short ?? 0)} 足りず、${paid === 'repay' ? '借りたお金を返せない' : '支払えない'}`, 'top-up': `${paid === 'repay' ? '返済' : '原価の支払い'}のために、元手を足した。現金だけが増えた` }[kind],
  en: ({ month, kind, deal, shortage }, { advanceRate }, paid) => (month === 0 ? 'Start: ' : `Month ${month}: `) + { start: 'The company starts', order: 'An order came in', advance: 'A deposit came in. Only cash went up', deliver: 'Delivered. Only profit went up', receive: `Received ${advanceRate > 0 ? 'the rest' : 'payment'} for ${deal === month ? 'this month' : `month ${deal}`}. Only cash went up`, borrow: 'Borrowed money. Only cash went up', 'pay-cost': 'Paid the costs. Only cash went down', repay: 'Repaid the loan. Only cash went down', shortage: `${man(shortage?.short ?? 0)} short. The company cannot ${paid === 'repay' ? 'repay the loan' : 'pay'}`, 'top-up': `Added capital for the ${paid === 'repay' ? 'repayment' : 'cost payment'}. Only cash went up` }[kind],
}[L];
/** 数の入る文。製品の文の関数を使うと、そこでの数の取り違えに気づけないので、別に書く */
const SAID = {
  ja: { month: (m) => (m === 0 ? '始まり' : `${m} か月目`), clock: (m) => `${m} / 36 か月目`, whatIf: (added) => `仮の続き（${added} を足した）`, parts: (first, added) => `${first}＋足した ${added}`, toDelivery: (m, amount) => `${m} か月目の納品（${amount}）へ`, short: (amount) => `${amount} 足りない`, loan: (amount, from, to) => `${amount}（${from} か月目に借り、${to} か月目に返す）`, limit: { limit: (growth) => `伸びの上限は ${growth}。それより上は、50 まで、どれも不足する`, 'short-at-zero': () => '伸び 0 でも不足する', 'none-in-range': () => '伸び 50 まで、不足しない' } },
  en: { month: (m) => (m === 0 ? 'Start' : `Month ${m}`), clock: (m) => `Month ${m} of 36`, whatIf: (added) => `What if (${added} added)`, parts: (first, added) => `${first} + ${added} added`, toDelivery: (m, amount) => `To the month ${m} delivery (${amount})`, short: (amount) => `${amount} short`, loan: (amount, from, to) => `${amount} (borrowed in month ${from}, repaid in month ${to})`, limit: { limit: (growth) => `Limit on growth: ${growth}. Anything above it, up to 50, runs short`, 'short-at-zero': () => 'Short even with growth of 0', 'none-in-range': () => 'No shortage up to growth of 50' } },
}[L];
/** 画面の文のうち、有る無しを調べる言葉 */
const WORDS = { ja: { dashed: '点線', circled: '丸の付いた', stopped: '不足して止まった' }, en: { dashed: 'Dashed', circled: 'circled', stopped: 'and stopped' } }[L];

const SIZES = [[1920,1080],[1680,1050],[1440,900],[1366,768],[1366,650],[1280,800],[1280,720],[1280,600],[1200,600],[1199,680],[1180,820],[1024,768],[1024,680],[900,700],[820,1180],[768,1024],[768,680],[767,544],[767,543],[844,390],[740,360],[667,375],[640,360],[568,320],[480,544],[480,543],[480,320],[480,272],[479,544],[430,932],[390,844],[390,667],[390,544],[360,740],[320,568],[320,544],[390,500],[360,480],[320,480]];
if (process.env.ONLY) { const only = process.env.ONLY.split(' '); SIZES.splice(0, Infinity, ...only.map((size) => { const found = SIZES.find((each) => each.join('x') === size); if (!found) throw new Error(`窓の一覧に無い: ${size}`); return found; })); }
const [part = 0, parts = 1, percent = 100] = process.argv.slice(2).map(Number), url = process.env.URL_OF_PAGE ?? 'http://127.0.0.1:4531/', M = 10_000;
if (!(Number.isInteger(part) && part >= 0 && part < parts)) throw new Error(`何組目は、0 から ${parts - 1} まで`);

const LOOKS = [['gap', 'tables'], ['flow', 'history'], ['gap', 'limit']], COMPARED = [['gap', 'versus'], ['flow', 'versus']];
// 「比べる」の求める値。製品の「場所」と分かれ目を使わず、月と取引の順（要件の BIZ-01）だけで求める
const ORDER = ['order', 'advance', 'deliver', 'receive', 'borrow', 'pay-cost', 'repay'];
const orderOf = ({ records }, i) => { const { month, kind, shortage } = records[i]; return kind === 'start' ? 0 : month * 100 + 10 * ORDER.indexOf(shortage ? shortage.payment : kind === 'top-up' ? records[i - 1].shortage.payment : kind) - (shortage ? 2 : kind === 'top-up' ? 1 : 0); };
const profitOf = ({ sales, costOfSales }) => sales - costOfSales, signed = (yen) => (yen > 0 ? '+' : '') + man(yen);
function versusOf(theirs, mine, position, reached, shown, ahead) {
  const [run, before] = [createRun(mine), createRun(theirs)], next = (i) => (i + 1 < run.records.length ? orderOf(run, i + 1) : Infinity), stop = before.firstShortage, stopAt = stop === null ? Infinity : orderOf(before, stop);
  const matched = before.records.filter((_, i) => orderOf(before, i) < Math.min(next(position), stopAt)).at(-1), a = matched.state.balances, b = run.records[position].state.balances;
  const splits = [profitOf, (x) => x.cash].map((valueOf) => { const end = Math.min(stopAt, run.firstShortage === null ? Infinity : orderOf(run, run.firstShortage)), at = (r, key) => r.records.filter((_, i) => orderOf(r, i) <= key).at(-1); return [...new Set([run, before].flatMap((r) => r.records.map((_, i) => orderOf(r, i))))].sort((x, y) => x - y).find((key) => key < end && valueOf(at(run, key).state.balances) !== valueOf(at(before, key).state.balances)); });
  const loanOf = (l) => (l ? SAID.loan(man(l.amount), l.borrowMonth, l.repayMonth) : T.conditions.noLoan), { lags } = T.conditions, written = { growth: man, capital: man, costRate: (x) => `${x}%`, advanceRate: (x) => `${x}%`, receiptLag: (x) => lags[x], paymentLag: (x) => lags[x], loan: loanOf };
  const ends = [before, run].map((r) => (r.firstShortage === null ? man(Math.min(...Array.from({ length: 36 }, (_, m) => r.records.filter((x) => x.month === m + 1).at(-1).state.balances.cash))) : SAID.short(man(r.records[r.firstShortage].shortage.short))));
  return {
    amounts: [a.cash, a.capital, profitOf(a), a.receivable, a.payable, a.advances, a.loan].map((yen) => `${T.versus.before} ${man(yen)}`),
    table: [...[[a.cash, b.cash], [profitOf(a), profitOf(b)], [a.receivable, b.receivable]].map(([x, y]) => [man(x), man(y), signed(y - x)]), [...ends, '']],
    differences: Object.keys(written).filter((k) => written[k](theirs[k]) !== written[k](mine[k])).map((k) => `${written[k](theirs[k])} → ${written[k](mine[k])}`),
    stopped: stopAt < next(position), hasStop: stop !== null, ring: stop !== null && before.records[stop].month <= shown && (ahead || stopAt < next(reached)),
    hasSplits: splits.map((key) => key !== undefined), drawn: splits.map((key) => key !== undefined && key < next(reached) && Math.floor(key / 100) <= shown),
  };
}
// 場面: 条件（標準と違う値）、進む先（月と取引の種類。'end' は終わり）、戻る数、範囲、比べる相手（before。省くと比べない）。番号では書かない。無ければ止まる
const G = 30 * M, loan = (amount, borrowMonth, repayMonth) => ({ amount: amount * M, borrowMonth, repayMonth });
const SCENES = [
  ['始まり', { growth: G }, [0, 'start']], ['直前', { growth: G }, [3, 'receive']], ['不足', { growth: G }, [3, 'shortage']], ['足した', { growth: G }, [3, 'top-up']],
  ['足した後に不足へ戻る', { growth: G }, [3, 'top-up'], { back: 1 }], ['6 か月目の終わり', { growth: G }, [6, 'pay-cost']], ['7 か月目', { growth: G }, [7, 'order']],
  ['36 か月', { growth: G }, 'end', { span: 36 }], ['36 か月から戻る', { growth: G }, 'end', { span: 36, back: 90 }], ['24 か月', { growth: G }, [20, 'deliver'], { span: 24 }],
  ['前金', { growth: G, advanceRate: 30 }, [6, 'advance']], ['遅らせた支払い', { growth: G, paymentLag: 1 }, [2, 'pay-cost']], ['すぐ入って、遅く払う', { receiptLag: 0, paymentLag: 1 }, [3, 'receive']],
  ['借りた', { growth: G, loan: loan(100, 3, 12) }, [3, 'borrow']], ['返した', { growth: G, loan: loan(100, 3, 12) }, [12, 'repay'], { span: 12 }],
  ['いちばん大きい数', { capital: 1000 * M, growth: 50 * M, costRate: 95, advanceRate: 50, paymentLag: 1, loan: loan(300, 1, 36) }, [36, 'deliver'], { span: 12 }],
  ['すぐ不足', { capital: 0, costRate: 95 }, [1, 'shortage']], ['返せない', { growth: G, costRate: 87, loan: loan(300, 2, 5) }, [5, 'shortage']],
  ['大きい額を 36 か月で', { capital: 1000 * M, growth: 49 * M, costRate: 51, advanceRate: 30 }, 'end', { span: 36, back: 90 }],
  ['足した額が多い', { capital: 163 * M, growth: 50 * M, costRate: 95 }, 'end', { span: 36 }], ['先を見せない', { growth: G }, [2, 'deliver'], { ahead: false }],
  ['「前」が無い', {}, [2, 'deliver'], { looks: COMPARED }], ['比べていない', { growth: G }, [3, 'shortage'], { looks: COMPARED }],
  ['比べる: 始まり', { growth: G }, [0, 'start'], { before: {} }], ['比べる: 不足', { growth: G }, [3, 'shortage'], { before: {} }], ['比べる: 足した', { growth: G }, [3, 'top-up'], { before: {} }],
  ['比べる: 同じ条件で不足', { growth: G }, [3, 'shortage'], { before: { growth: G } }], ['比べる: 原価が 1% 違う不足', { growth: G, costRate: 81 }, [3, 'shortage'], { before: { growth: G } }],
  ['比べる:「前」が止まった', { growth: G, receiptLag: 1 }, [4, 'deliver'], { before: { growth: G } }], ['比べる: 36 か月', { growth: G, receiptLag: 1 }, 'end', { span: 36, before: { growth: G } }],
  ['比べる:「前」だけの分かれ目', { growth: G, paymentLag: 1 }, [1, 'deliver'], { before: { growth: G } }], ['比べる: 返した', { growth: G, loan: loan(100, 3, 12) }, [12, 'repay'], { span: 12, before: { growth: G } }],
  ['比べる: 全部違う', { capital: 1000 * M, growth: 50 * M, costRate: 95, receiptLag: 0, advanceRate: 50, paymentLag: 1, loan: loan(300, 1, 36) }, [36, 'deliver'], { span: 12, back: 60, before: { capital: 999 * M, growth: 49 * M, costRate: 94, receiptLag: 2, loan: loan(299, 2, 35) } }],
  ['比べる: 足した額が多い', { capital: 163 * M, growth: 50 * M, costRate: 95 }, 'end', { span: 36, before: { capital: 0, costRate: 95 } }], ['比べる: 先を見せない', { growth: G, receiptLag: 1 }, [2, 'deliver'], { ahead: false, before: { growth: G } }],
].map(([name, more, to, { back = 0, span = 6, ahead = true, before, looks = before ? COMPARED : LOOKS } = {}]) => {
  const conditions = { ...STANDARD, ...more }, { records } = createRun(conditions), reached = to === 'end' ? records.length - 1 : records.findIndex((r) => r.month === to[0] && r.kind === to[1]);
  if (reached < 0) throw new Error(`場面が無い: ${name}`);
  const position = reached - back, now = records[position], shown = [6, 12, 24, 36].find((n) => n >= Math.max(span, now.month)), next = records.findIndex((r, i) => i >= reached && r.kind === 'shortage');
  // 取引の流れの、行と額。受注した注文の、新しいほうから 4 件
  const deals = records.slice(0, position + 1).filter((r) => r.kind === 'order' && r.month > Math.max(1, now.month) - 4).map(({ deal, amount }) => ({ deal, sales: man(amount), amounts: [`+${man(amount * (1 - conditions.advanceRate / 100))}`, `−${man((amount * conditions.costRate) / 100)}`], canGo: records.findIndex((r) => r.kind === 'deliver' && r.deal === deal) <= reached }));
  const limit = growthLimit(conditions), written = limit.kind === 'limit' ? SAID.limit.limit(man(limit.growth)) : SAID.limit[limit.kind]();
  const { balances, topUps } = now.state, profit = profitOf(balances), last = records[position - 1]?.state.balances, terms = (b) => (b ? [b.cash, b.capital, profitOf(b), b.receivable, b.payable, b.advances, b.loan] : Array(7).fill(0)), before7 = terms(last), moved = [profit - (last ? profitOf(last) : 0), balances.cash - (last?.cash ?? 0)].map((yen) => (yen === 0 ? T.story.still : signed(yen)));
  const marks = records.filter((r, i) => r.kind === 'shortage' && r.month <= shown && (i <= reached || (ahead && i === next))).length;
  const versus = before === undefined ? null : versusOf({ ...STANDARD, ...before }, conditions, position, reached, shown, ahead);
  return { name, conditions, looks, before: versus && { ...STANDARD, ...before }, versus, moves: records.slice(1, reached + 1).map((r) => (r.kind === 'top-up' ? 'topUp' : 'step')), back, span, ahead, marks, deals, rows: reached + 1, here: [SAID.month(now.month), T.kinds[now.kind], man(now.amount), man(now.state.balances.cash)], written,
    heading: titleOf(now, conditions, (now.kind === 'top-up' ? records[position - 1] : now).shortage?.payment), changes: terms(balances).map((yen, i) => (yen === before7[i] ? null : signed(yen - before7[i]))), moved: `${T.story.profit} ${moved[0]}${T.story.cash} ${moved[1]}`, entry: now.entry && ['debit', 'credit'].flatMap((side) => now.entry[side].map((line) => `${T.story[side]} ${T.story.accounts[line.account]} ${man(line.amount)}`)), unpaid: now.shortage ? now.state.receivables.map((lot) => SAID.toDelivery(lot.deal, man(lot.amount))) : [], clock: SAID.clock(now.month), whatIf: topUps ? SAID.whatIf(man(topUps)) : null, partsText: topUps ? SAID.parts(man(conditions.capital), man(topUps)) : null,
    amounts: terms(balances).map(man), short: now.shortage && man(now.shortage.short), hasLoan: conditions.loan !== null };
});

// 共有 URL の知らせ（設計書 5.12・5.14）。開けない URL でページを開いた（代わりに「伸びる会社」の始まりを出す）、後から開けない URL に替えた、コピーできない。文は、いちばん長いものと、2 つの種類
const NOTICES = [
  ['開けない URL で開いた', '比べる: 始まり', `${T.share.problems.newer}${T.space}${T.share.start(T.experiments['growing-1'])}`, null], ['開けない URL に替えた', '不足', `${T.share.problems.newer}${T.space}${T.share.same}`, `location.hash = 'v=9'`],
  ['コピーできない', '比べる: 不足', T.share.manual, `Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error()) } }); document.querySelector('header [aria-label="${T.share.copy}"]').click()`],
].map(([name, scene, text, act]) => ({ ...SCENES.find((each) => each.name === scene), name: `知らせ（${name}）`, notice: text, act }));

/** 知らせの間に、低くなりすぎないかを見るもの */
const ROOMS = [['図', '.figure .stage'], ['小さい図', '.mini .stage'], ['値の欄', '.values .scroll-pane']];
/** 知らせを隠して、いまの窓での高さを測る */
const BASE = `(async () => { const quiet = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '.notice { display: none !important } * { --notice: 0rem !important }' })); await tools.drawn(); const seen = Object.fromEntries(${JSON.stringify(ROOMS)}.map(([name, q]) => [name, document.querySelector(q).getBoundingClientRect().height])); quiet.remove(); await tools.drawn(); return seen; })()`;

/** ページの中で使う小さな道具 */
const TOOLS = `window.tools = (() => {
  const T = ${JSON.stringify(T, (_, value) => (typeof value === 'function' ? undefined : value))}, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), drawn = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok())));
  const all = (q, r = document) => [...r.querySelectorAll(q)], one = (q) => document.querySelector(q), button = (text) => all('button').find((b) => b.firstChild?.textContent === text), group = (name) => one('[role=group][aria-label="' + name + '"]'), knob = (name) => one('[data-knob="' + name + '"]');
  const press = (e, what) => { if (!e || e.getAttribute('aria-disabled') === 'true') throw new Error('押せない: ' + what); e.click(); };
  const pick = (name, index) => { const e = group(name).children[index]; if (e.getAttribute('aria-pressed') !== 'true') press(e, name + index); };
  const set = (e, value) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, String(value)); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  // 文の中に、その言葉があるか。数の一部（「13 か月目」の中の「3 か月目」、「1,200」の中の「200」）は、数えない
  const has = (whole, part) => { for (let i = whole.indexOf(part); i >= 0; i = whole.indexOf(part, i + 1)) if (!(/^[0-9]/.test(part) && /[0-9][,.]?$/.test(whole.slice(0, i))) && !(/[0-9]$/.test(part) && /^[,.]?[0-9]/.test(whole.slice(i + part.length)))) return true; return false; };
  return { T, wait, drawn, all, one, button, group, knob, press, pick, set, has };
})()`;
const GO_ON = `.entry button`;
const setup = ({ conditions, before, moves, back, span, ahead }) => `(async () => {
  const { T, wait, all, one, button, group, knob, press, pick, set } = tools, t = T.conditions;
  set(one('header select'), 'flat-1'); await wait(0);
  for (const [c, isLast] of ${JSON.stringify(before ? [[before, false], [conditions, true]] : [[conditions, true]])}) {
    for (const k of ['capital', 'growth', 'costRate', 'advanceRate']) { set(knob(k), c[k]); await wait(0); }
    pick(t.receiptLag, c.receiptLag); await wait(0); pick(t.paymentLag, c.paymentLag); await wait(0); pick(t.loan, c.loan ? 1 : 0); await wait(0);
    for (const [k, v] of Object.entries(c.loan ?? {})) { set(knob(k), v); await wait(0); }
    if (!isLast) { pick(T.values.title, 1); await wait(0); press(button(T.versus.keep), '「前」にする'); await wait(0); }
  }
  pick(T.controls.unit, 0); await wait(0);
  for (const move of ${JSON.stringify(moves)}) { press(move === 'step' ? button(T.controls.step) : one('${GO_ON}'), move); await null; }
  await wait(0); for (let i = 0; i < ${back}; i += 1) { press(button(T.controls.stepBack), '戻る'); await null; } await wait(0);
  const figures = group(T.chooseFigure).children; if (figures[0].getAttribute('aria-pressed') !== 'true') press(figures[0], 'すき間の図'); await wait(0); const spans = [...group(T.gap.span).children], at = spans.find((b) => b.firstChild.textContent === '${span}'); if (at.getAttribute('aria-disabled') !== 'true') press(at, '範囲'); await wait(0);
  const show = button(T.gap.ahead); if ((show.getAttribute('aria-pressed') === 'true') !== ${ahead}) press(show, '先も見せる'); await wait(0);
})()`;
const show = ([figure, tab]) => `(async () => { const { T, wait, press, group } = tools, pick = (name, text) => { const e = [...group(name).children].find((b) => b.firstChild.textContent === text); if (e.getAttribute('aria-pressed') !== 'true') press(e, text); }; pick(T.chooseFigure, T[${JSON.stringify(figure)}].title); pick(T.values.title, T.values.tabs[${JSON.stringify(tab)}]); await wait(0); })()`;
const probe = (scene, [figure, tab]) => `(async () => {
  const { T, drawn, all, one, button, group, knob, press } = tools, want = ${JSON.stringify(scene)}, figure = '${figure}', tab = '${tab}', other = figure === 'gap' ? 'flow' : 'gap', big = ${percent > 100}, out = [], add = (what) => out.push(what), box = (e) => e.getBoundingClientRect(); let splits = 0, covered = 0;
  await drawn(); scrollTo(0, 0); for (const e of all('.scroll-pane')) if (!e.querySelector('.history')) e.scrollTop = 0;
  // 履歴は、開くと、ひとりでに、いまの行が見える所まで送られる。前の窓の検査が欄を送っているので、開き直して、ほかの検査が送る前に確かめる
  if (tab === 'history') { for (const each of ['limit', 'history']) { press([...group(T.values.title).children].find((b) => b.firstChild.textContent === T.values.tabs[each]), each); await drawn(); } const [a, b, h] = ['.history [aria-current]', '.values .scroll-pane', '.history thead'].map((q) => box(one(q))); if (b.height < h.height + a.height) add('履歴の欄が、1 行も見えないほど低い'); else if (a.top < h.bottom - 1.5 || a.bottom > b.bottom + 1.5) add('履歴のいまの行が、欄の中に見えない'); }
  const is = (condition) => matchMedia(condition).matches, wide = is('(width >= 48rem)'), notice = one('.notice'), fits = !big && (is('(width >= 1200px)') ? is('(height >= 600px)') : is('(width >= 768px)') && is('(height >= 680px)')), promised = fits && !notice, coarse = matchMedia('(pointer: coarse)').matches;
  const hit = (a, b, m = 1) => a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m;
  // (1) はみ出し・重なり・切れ
  const over = (what) => { const d = document.documentElement.scrollWidth - innerWidth; if (d > 0) add(what + ' ' + d); }; over('横にはみ出す');
  const panels = all('header, .notice, .controls, .story, .figure, .mini, .values, .equation-panel').filter((e) => box(e).width > 0), nameOf = (e) => e.getAttribute('aria-label') ?? e.tagName; if (panels.length !== (wide ? 7 : 6) + (notice ? 1 : 0)) add('欄の数が違う ' + panels.length);
  panels.forEach((a, k) => panels.slice(k + 1).forEach((b) => { if (hit(box(a), box(b))) add('欄が重なる ' + nameOf(a) + ' / ' + nameOf(b)); }));
  for (const e of [...panels, ...all('.condition, .story .scroll-pane, .values .scroll-pane, .figure-note')]) if (e.scrollWidth > e.clientWidth + 1) add('中身が横にはみ出す ' + (e.getAttribute('aria-label') ?? e.className.slice(0, 24)) + ' ' + (e.scrollWidth - e.clientWidth));
  for (const q of ['.figure', '.controls', '.equation-panel']) { const e = one(q); if (e.scrollHeight > e.clientHeight + 1) add('中身が縦にはみ出す ' + q + ' ' + (e.scrollHeight - e.clientHeight)); }
  for (const e of all('.scroll-pane')) if (e.scrollHeight > e.clientHeight + 1 && !/auto|scroll/.test(getComputedStyle(e).overflowY)) add('切れているのに、送れない ' + e.className.slice(0, 24));
  for (const e of all('.term dt, .term dd:not(.sr-only), .term dt > span')) if (e.scrollWidth > e.clientWidth + 1) add('式の欄が切れる ' + e.textContent);
  for (const e of all('.values :is(th, td)')) if (e.scrollWidth > e.clientWidth + 1) add('表の字が、隣の列にかかる ' + (tab === 'history' ? '履歴' : e.textContent) + ' ' + (e.scrollWidth - e.clientWidth));
  const stage = box(one('.stage')); if (stage.height < 110) add('図が小さすぎる ' + Math.round(stage.height)); if (one('.story .scroll-pane').clientHeight < 40) add('解説がつぶれる'); for (const e of all('.mini, .values')) if (box(e).width > 0 && box(e).height < (promised ? 80 : 40)) add('欄がつぶれる ' + nameOf(e) + ' ' + Math.round(box(e).height));
  if (promised) { if (document.documentElement.scrollHeight > innerHeight + 1) add('約束した高さで送る ' + (document.documentElement.scrollHeight - innerHeight)); for (const e of panels) if (box(e).bottom > innerHeight + 1) add('窓の外 ' + nameOf(e)); }
  // 知らせの間は、その分（64 ピクセル）だけ、ページが高くなってよい
  if (Boolean(notice) !== Boolean(want.notice)) add('知らせの有無が違う'); if (notice) { const more = document.documentElement.scrollHeight - innerHeight; if (fits && more > 65) add('知らせの分より高くなる ' + more); if (fits) { if (!want.base) add('知らせの無いときの高さを、測っていない'); else for (const [name, q] of ${JSON.stringify(ROOMS)}) { const now = box(one(q)).height; if (!(want.base[name] > 0) || now < want.base[name] - 1) add('知らせの間に、' + name + 'が、約束のいちばん低い窓より低い ' + Math.round(now) + '（' + Math.round(want.base[name]) + '）'); } } if (box(notice).top < box(one('header')).bottom || box(notice).bottom > box(one('.controls')).top) add('知らせが、題名のすぐ下に無い'); }
  if (!wide && !big && ((innerWidth >= 480 && innerHeight >= 272) || innerHeight >= 544)) { const [a, b] = [box(one('.story')), box(one('.figure'))], d = Math.max(a.bottom, b.bottom) - Math.min(a.top, b.top); if (d > innerHeight + 0.5) add('解説と図が一度に入らない ' + Math.round(d - innerHeight)); }
  if (all('.stage svg').length !== (wide ? 2 : 1)) add('図の数が違う');
  for (const s of all('.stage svg')) { const r = box(s), texts = all('text', s), boxes = texts.map(box), size = s.closest('.mini') ? '小さい図' : '図'; boxes.forEach((b, k) => { if (b.left < r.left - 1 || b.right > r.right + 1 || b.top < r.top - 1 || b.bottom > r.bottom + 2) add(size + 'の文字がはみ出す ' + texts[k].textContent); boxes.slice(k + 1).forEach((c, j) => { if (hit(b, c, 2.5)) add(size + 'の文字が重なる ' + texts[k].textContent + ' × ' + texts[k + 1 + j].textContent); }); }); for (const e of all('circle', s)) { const b = box(e); if (b.left < r.left || b.right > r.right || b.top < r.top || b.bottom > r.bottom) add(size + 'の丸がはみ出す'); } }
  // (2) 要る操作に、本当に触れるか
  const touch = (e, what) => { if (!e) return add('操作が無い ' + what); e.scrollIntoView({ block: 'nearest' }); const b = box(e); if (b.width < 8 || b.height < 8 || b.left < -1 || b.right > innerWidth + 1) return add('見えない ' + what); const on = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2); if (!on || !(e === on || e.contains(on))) add('触れない ' + what + '（' + (on?.className?.baseVal ?? on?.className ?? '') + '）'); if (coarse && !big && (innerWidth < 768 || innerHeight < 544) && e.type !== 'range' && (b.width < 24 || b.height < 24)) add('指の的が小さい ' + what + ' ' + Math.round(b.width) + '×' + Math.round(b.height)); };
  const c = T.controls, k = T.conditions, main = [['実験', one('header select')], ['使い方', one('header [aria-haspopup=dialog]')], ['Run', button(c.run)], ['Step Back', button(c.stepBack)], ['Step', button(c.step)], ['単位', group(c.unit).lastChild], ['伸び', knob('growth')], ['入金', group(k.receiptLag).lastChild], ['図を選ぶ', group(T.chooseFigure).lastChild], ['値の欄を選ぶ', group(T.values.title).lastChild], ...(figure === 'gap' ? [['先も見せる', button(T.gap.ahead)], ['範囲', group(T.gap.span).lastChild]] : []), ...all('[data-part=row]').filter((e) => e.checkVisibility()).map((e) => ['流れの行 ' + e.getAttribute('aria-label'), e]), ...(tab === 'history' ? [['履歴のいまの行', one('.history [aria-current] button')]] : []), ['眺める', button(T.gaze.open)], ['比べる', button(T.versus.title)], ...(tab === 'versus' ? [['「前」にする', button(T.versus.keep)], ...(want.versus ? ['profit', 'cash'].filter((_, i) => want.versus.hasSplits[i]).map((what) => [what + ' の分かれ目へ', button(T.versus.toSplit[what])]) : [])] : [])], more = [['速さ', group(c.speedIs).lastChild], ['Reset', button(c.reset)], ['直前へ', button(c.toShortage)], ...['history', 'capital', 'costRate', 'advanceRate', ...(want.hasLoan ? ['amount', 'borrowMonth', 'repayMonth'] : [])].map((n) => [n, knob(n)]), ['支払い', group(k.paymentLag).lastChild], ['借入', group(k.loan).lastChild]];
  for (const [n, e] of [...main, ...(wide ? more : [])]) touch(e, n); if (want.short) { all('${GO_ON}').forEach((e, i) => touch(e, i === 0 ? '元手に足す' : e.textContent)); if (all('${GO_ON}').slice(1).map((e) => e.textContent).join() !== want.unpaid.join()) add('まだ入金されていない売上のボタンが違う'); }
  if (!wide) { if (more.some(([, e]) => box(e).width > 0)) add('畳むはずの操作が出ている'); button(c.more).click(); await drawn(); for (const [n, e] of more) touch(e, '開いて ' + n); over('開くと横にはみ出す'); if (one('.controls').scrollWidth > one('.controls').clientWidth + 1) add('開くと中身がはみ出す'); button(c.more).click(); await drawn(); }
  scrollTo(0, 0); for (const e of all('.scroll-pane')) e.scrollTop = 0;
  // (3) いつも出すものと、送らずに見える約束のものが、隠れず、切れず、上に何も無く、見える所にあるか
  const shown = (what, e, text, scroll = !promised) => { if (!e) return add('見えない ' + what + '（無い）'); if (text !== undefined && !tools.has(e.textContent, text)) return add('見えない ' + what + '（文が違う: ' + e.textContent + '）'); if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return add('見えない ' + what + '（隠れている）'); if (scroll) e.scrollIntoView({ block: 'nearest' });
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), range = document.createRange(); while (walk.nextNode()) { range.selectNodeContents(walk.currentNode); for (const q of [...range.getClientRects()].filter((q) => q.width > 1)) { const owner = walk.currentNode.parentElement; for (let p = owner; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; const b = box(p); if (q.left < b.left - 1 || q.right > b.right + 1 || q.top < b.top - 2 || q.bottom > b.bottom + 2) return add('見えない ' + what + '（' + String(p.className.baseVal ?? p.className).slice(0, 20) + ' で切れる）'); }
      if (q.left < -1 || q.right > innerWidth + 1 || q.top < -2 || q.bottom > innerHeight + 2) return add('見えない ' + what + '（窓の外 ' + [q.left, q.right, q.top, q.bottom].map(Math.round) + '）'); const on = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2); if (!on || !(owner === on || owner.contains(on))) return add('見えない ' + what + '（上に重なる ' + String(on?.className?.baseVal ?? on?.className ?? '').slice(0, 20) + '）'); } } };
  shown('月', one('[data-part=clock]'), want.clock); if (want.whatIf) shown('仮の続き', one('[data-part=clock]'), want.whatIf); else if (one('[data-part=clock] span')) add('足していないのに、仮の続きがある');
  shown('結末の 1 行', one('[data-part=outcome]'), T.unit); all('.term').forEach((e, i) => { shown('式の額 ' + i, e.children[1], want.amounts[i]); if (e.children[1].textContent !== ['', '＝', '＋', '−', '＋', '＋', '＋'][i] + want.amounts[i]) add('式の額が違う ' + i + ' ' + e.children[1].textContent); const moved = e.querySelector('[data-part=change]'); if (want.changes[i] !== null) { shown('式の動いた額 ' + i, moved, want.changes[i]); if (moved && moved.textContent !== want.changes[i]) add('式の動いた額が違う ' + i + ' ' + moved.textContent); } else if (moved) add('動いていないのに、動いた額がある ' + i); }); if (want.partsText) shown('内訳', one('[data-part=parts]'), want.partsText); else if (one('[data-part=parts]')) add('足していないのに、内訳がある'); shown('式の単位', one('.equation [data-part=unit]'), T.unit); shown('図の単位', one('.figure .stage [data-part=unit]'), T.unit); if (figure === 'gap') shown('図の現金', one('[data-part=label-cash]'), want.amounts[0]); if (wide && other === 'flow') shown('小さい図の単位', one('.mini [data-part=unit]'), T.unit);
  if (notice) { shown('知らせの文', notice.querySelector('p'), want.notice); touch(button(T.share.close), '知らせを閉じる'); const field = notice.querySelector('input'); if (field) { touch(field, 'コピーする URL'); if (box(field).width < 120) add('URL の欄が狭い ' + Math.round(box(field).width)); } scrollTo(0, 0); }
  // 題名の段: 「URL をコピー」が押せて、字（狭い窓では印）が切れない。並ぶものが重ならない。言語を選べる、幅 480 から 1 段に収まる、実験の名前が切れない
  { const e = one('header select'), pen = document.createElement('canvas').getContext('2d'), style = getComputedStyle(e); pen.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily; const text = e.selectedOptions[0].textContent, room = e.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 14; if (pen.measureText(text).width > room) add('実験の名前が切れる ' + text + ' ' + Math.round(pen.measureText(text).width - room)); for (const b of all('header [lang]')) touch(b, '言語 ' + b.lang); { const copy = one('header [aria-label="' + T.share.copy + '"]'), items = [one('h1'), one('header label'), copy, one('header [role=group]')].map(box), said = copy && [...copy.children].filter((s) => box(s).width > 0); touch(copy, 'URL をコピー'); if (said?.length !== 1 || (innerWidth >= 512 && !big) !== (said[0].textContent !== '') && !big) add('「URL をコピー」の字と印の出し分けが違う'); if (copy.scrollWidth > copy.clientWidth + 1) add('「URL をコピー」の字が切れる'); items.forEach((a, i) => items.slice(i + 1).forEach((b) => { if (hit(a, b)) add('題名の段で重なる'); })); /* 案内に「題名のそばの、実験を選ぶ欄」と書いてある。右か、大きい文字の狭い窓では、すぐ下（1J-04） */ const [title, menu] = [one('h1'), e].map(box); const isRight = menu.left >= title.right && menu.top < title.bottom && title.top < menu.bottom, isBelow = big && menu.left < title.right && menu.top >= title.bottom && menu.top - title.bottom <= 16; if (!isRight && !isBelow) add('実験を選ぶ欄が、題名のそばに無い'); } if (!big && innerWidth >= 480 && box(one('header')).height > 36) add('題名の段が 1 段に収まらない ' + Math.round(box(one('header')).height)); }
  // 仕訳。1 行に 1 つの科目
  { const rows = all('.entry tr').map((e) => [e.querySelector('th span'), e.querySelector('th').lastChild, e.lastChild].map((each) => each.textContent).join(' ')); if (rows.join() !== (want.entry ?? []).join()) add('仕訳が違う ' + rows.join()); if (all('.entry th span').some((e) => e.getClientRects().length > 1)) add('借方・貸方の字が折れる');
    all('.entry tr').forEach((e, i) => { shown('仕訳 ' + i, e.children[0].firstElementChild, undefined, true); shown('仕訳の額 ' + i, e.lastElementChild, undefined, true); }); for (let e = one('.entry'); e; e = e.parentElement) e.scrollTop = 0; scrollTo(0, 0); }
  // 解説の題と「利益 ±／現金 ±」の行と、足して続けるボタンは、狭い窓でも、欄の中を送らずに見える
  { const pane = one('.story .scroll-pane'), room = box(pane), low = [one('.story h3'), one('.story [data-part=moved]'), ...(want.short ? [one('${GO_ON}')] : [])].filter((e) => box(e).bottom > room.bottom + 1); if (!big && low.length > 0) add('解説の初めの部分が、送らないと見えない ' + low.map((e) => e.textContent.slice(0, 12)).join('・')); }
  scrollTo(0, 0); if (one('.story h3').textContent !== want.heading) add('解説の題が違う ' + one('.story h3').textContent + '（' + want.heading + '）'); shown('解説の題', one('.story h3'), want.heading); shown('動いた額', one('.story [data-part=moved]'), want.moved); if (want.short) { shown('元手に足す', one('${GO_ON}'), want.short); if (figure === 'gap') shown('図の足りない額', one('[data-part=label-short]'), want.short); }
  // 値の欄: 単位と、欄ごとの中身。履歴は、進めた後に、ひとりでに、いまの行が見える
  scrollTo(0, 0); { const pane = one('.values .scroll-pane'), where = '値の欄の', rows = all('.history tbody tr');
    if (tab === 'tables') { shown(where + '単位', one('.sheet thead th'), T.unit); if (all('.sheet').length !== 3) add('表の数が違う'); const [cash, capital, , receivable] = want.amounts, bs = all('.sheet')[1]; for (const [i, v] of [[0, cash], [1, receivable], [7, capital]]) if (all('tbody tr', bs)[i].children[1]?.textContent !== v) add('貸借対照表が違う ' + i); { const hints = all('tbody th[scope=row] span', bs), said = ['cash', 'receivable', 'payable', 'advances', 'loan', 'capital', 'profit'].map((key) => T.equation.hints[key]); if (hints.length !== 7) add('科目の説明の数が違う ' + hints.length); if (box(pane).height > 60) hints.forEach((e, i) => shown('科目の説明 ' + i, e, said[i], true)); scrollTo(0, 0); pane.scrollTop = 0; } if (box(pane).height > 60) { pane.scrollTop = 1e6; const last = all('.sheet')[2], h = box(one('.sheets .sheet:last-child thead th')); if (h.top < box(pane).top - 1.5) add('見出しが留まっていない'); pane.scrollTop = 0; } }
    if (tab === 'limit') { shown(where + '単位', one('.values .scroll-pane p'), T.unit); if (!tools.has(pane.textContent, want.written)) add('上限の文が違う'); }
    if (tab === 'history') { const now = one('.history [aria-current]'); if (rows.length !== want.rows) add('履歴の行の数が違う ' + rows.length); if (want.here.some((v, i) => now.children[i].textContent !== v)) add('いまの行が違う ' + now.textContent); shown(where + '単位', one('.history thead th'), T.unit); } }
  // 取引の流れの、行と額
  for (const q of [figure === 'flow' ? '.figure' : wide ? '.mini' : null].filter(Boolean)) { const rows = all(q + ' [data-part=deal]'), say = q === '.mini' ? '小さい流れ' : '流れ'; if (rows.map((e) => e.dataset.deal).join() !== want.deals.map((d) => d.deal).join()) add(say + 'の行が違う'); const amounts = all(q + ' [data-part=amount]').map((e) => e.textContent).join(); if (amounts ? amounts !== want.deals.flatMap((d) => d.amounts).join() : q === '.figure' && !big && want.deals.length > 0) add(say + 'の額が違う ' + amounts); if (all(q + ' [data-part=row]').length !== want.deals.filter((d) => d.canGo).length) add(say + 'のボタンの数が違う'); if ((want.deals.length === 0) !== one(q).textContent.includes(T.flow.none)) add(say + 'の、行が無いときの文が違う'); }
  // 比べる（UI-05、CMP-01〜06）。「前」の額・表・違う条件・分かれ目。比べていなければ、どこにも無い
  { const v = want.versus, hints = all('.term [data-part=before]'), note = one('.figure-note'), said = one('[data-part=differences]'), kept = hints.filter((e) => want.partsText === null || !e.closest('.term').querySelector('[data-part=parts]')), marks = (q) => all(q).length;
    if (button(T.versus.title).getAttribute('aria-pressed') !== String(v !== null)) add('「比べる」のボタンの入り切りが違う');
    if (!v) { if (hints.length + marks('[data-part^=before], [data-part^=split], [data-part=label-stopped]') > 0 || said || /${T.versus.before} [0-9]|${WORDS.dashed}/.test(document.body.textContent)) add('比べていないのに、「前」がある'); if (tab === 'versus' && all('.values table').length > 0) add('比べていないのに、比べる表がある'); }
    else { const amounts = want.partsText ? v.amounts.filter((_, i) => i !== 1) : v.amounts; if (hints.map((e) => e.textContent).join() !== amounts.join()) add('式の欄の「前」の額が違う ' + hints.map((e) => e.textContent).join()); hints.forEach((e, i) => shown('「前」の額 ' + i, e, amounts[i]));
      const parts = said?.textContent ?? ''; if (v.differences.length === 0 ? !parts.includes(T.versus.same) : v.differences.some((each) => !tools.has(parts, each))) add('違う条件が違う ' + parts); if (parts.includes(T.versus.many) !== v.differences.length > 1) add('「決められない」の有無が違う'); if (parts.includes('${WORDS.circled}') !== (figure === 'gap' && v.hasStop)) add('丸の付いた ✕ の説明の有無が違う'); if (said && Math.min(note.clientHeight, innerHeight * 0.9) < box(said).height) { if (note.scrollHeight > note.clientHeight + 1 && !/auto|scroll/.test(getComputedStyle(note).overflowY)) add('違う条件が切れる'); } else shown('違う条件', said, undefined, true); scrollTo(0, 0); note.scrollTop = 0;
      const rows = all('.values tbody tr').map((r) => [...r.children].slice(1).map((e) => e.textContent)); v.table.forEach((r, i) => { if (r.join() !== rows[i]?.join()) add('比べる表が違う ' + rows[i]?.join()); }); shown('比べる表の単位', one('.sheet thead th'), T.unit); const pane = one('.values .scroll-pane'); if (pane.textContent.includes('${WORDS.stopped}') !== v.stopped) add('「前」が止まった知らせの有無が違う'); scrollTo(0, 0);
      const root = figure === 'gap' ? '.figure' : '.mini'; if (wide || figure === 'gap') { const stage = box(one(root + ' .stage')), rings = all(root + ' [data-part=before-shortage] circle').map(box), others = all(root + ' :is([data-part=cross], text, [data-part=split-cash], [data-part=split-profit])').map((e) => [e, box(e)]); if (rings.length !== Number(v.ring)) add('丸付きの ✕ の数が違う ' + rings.length); for (const r of rings) { if (r.left < stage.left || r.right > stage.right || r.top < stage.top || r.bottom > stage.bottom) add('丸付きの ✕ がはみ出す'); for (const [e, b] of others) if (hit(r, b, root === '.mini' ? 4 : 2)) add('丸付きの ✕ が重なる ' + root + ' ' + (e.dataset.part ?? e.textContent)); }
        if (!all(root + ' [data-part=before] path').every((e) => getComputedStyle(e).strokeDasharray !== 'none' && getComputedStyle(e).fill === 'none') || marks(root + ' [data-part=before]') !== 1) add('「前」の線が、点線でない'); }
      if (figure === 'gap') { const names = ['profit', 'cash'].filter((_, i) => v.drawn[i]), buttons = all('.figure [data-part=split]'); if (names.some((n) => marks('.figure [data-part=split-' + n + ']') !== 1) || buttons.length !== names.length) add('◇ の数が違う ' + buttons.length); splits += buttons.length; buttons.forEach((e, i) => { e.scrollIntoView({ block: 'center' }); const b = box(e), on = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2); /* 重なると、上にある現金へ移る。そのときは、「比べる」の欄のボタンから移れる（UI-13、P26）。触れるかは (2) で見ている */ if (on !== e) { if (names[i] === 'profit' && on === buttons[1] && ['profit', 'cash'].every((what) => button(T.versus.toSplit[what])?.closest('.values'))) covered += 1; else add('◇ に触れない ' + names[i] + '（' + (on?.className?.baseVal ?? on?.className ?? '') + '）'); } if (b.width < 23.9 || b.height < 23.9) add('◇ の的が小さい ' + b.width); }); all('.figure .stage text').map((e) => [e, box(e)]).forEach(([e, t]) => { if (all('.figure [data-part=split-cash], .figure [data-part=split-profit]').some((d) => hit(box(d), t, 3))) add('◇ に字がかかる ' + e.textContent); }); } } }
  // (4) 不足の ✕ の数と、字に隠れないか。小さい図では、数だけ
  scrollTo(0, 0); if (wide || figure === 'gap') { const root = figure === 'gap' ? '.figure' : '.mini', stage = box(one(root + ' .stage')), marks = all(root + ' [data-part=cross]').map(box), texts = all(root + ' .stage text').map(box); if (marks.length !== want.marks) add('不足の ✕ の数が違う ' + marks.length + '（' + want.marks + '）'); for (const m of marks) { if (m.left < stage.left || m.right > stage.right || m.top < stage.top || m.bottom > stage.bottom) add('不足の ✕ がはみ出す'); if (texts.some((t) => hit(m, t, 3))) add('不足の ✕ に字がかかる'); } }
  // 押せないわけが、窓の横からはみ出さない
  for (const e of all('.why')) { e.style.display = 'block'; const b = box(e); if (b.width > 0 && (b.left < -1 || b.right > innerWidth + 1)) add('わけがはみ出す ' + e.textContent.slice(0, 8)); e.style.display = ''; }
  scrollTo(0, 0); return { out, split: [splits, covered], 値: one('.values .scroll-pane').clientHeight, 小さい図: Math.round(all('.mini .stage').map((e) => box(e).height)[0]), 図: Math.round(stage.width) + '×' + Math.round(stage.height), 解説: one('.story .scroll-pane').clientHeight, 操作: Math.round(box(one('.controls')).height) };
})()`;

const page = await launch({ text: (16 * percent) / 100, fast: true }), found = new Map(), sizes = new Map(), seenSplits = [0, 0]; let total = 0;
await page.size(1440, 900); await page.open(url); await page.run(TOOLS); await page.run(`(async () => { document.querySelector('header [lang=${L}]').click(); await tools.wait(0); if (document.documentElement.lang !== '${L}') throw new Error('言語が替わらない'); })()`);
if (process.env.BREAK) await page.run(`document.head.append(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(process.env.BREAK)} }))`);
for (const [index, scene] of SCENES.entries()) {
  if (index % parts !== part) continue;
  await page.size(1440, 900); await page.run(setup(scene));
  for (const look of scene.looks) { await page.run(show(look)); for (const [width, height] of SIZES) {
    await page.size(width, height); const { out, split, ...measured } = await page.run(probe(scene, look)); total += 1; split.forEach((n, i) => { seenSplits[i] += n; });
    if (index === part && look === scene.looks[0]) sizes.set(`${width}×${height}`, measured);
    for (const what of out) found.set(what, [...(found.get(what) ?? []), `${width}×${height} ${scene.name} ${look.join('・')}`]);
  } }
}
for (const [index, scene] of NOTICES.entries()) {
  if ((SCENES.length + index) % parts !== part) continue;
  await page.size(1440, 900); if (scene.act === null) { await page.open('about:blank'); await page.open(`${url}#v=9`); await page.run(TOOLS); if (process.env.BREAK) await page.run(`document.head.append(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(process.env.BREAK)} }))`); } else { await page.run(setup(scene)); await page.run(`(async () => { ${scene.act}; await tools.wait(100); })()`); }
  for (const look of scene.looks) { await page.run(show(look)); const bases = new Map(); for (const [width, height] of SIZES) {
    if (percent === 100 && width >= 768 && !bases.has(width)) { await page.size(width, width >= 1200 ? 600 : 680); bases.set(width, await page.run(BASE)); }
    await page.size(width, height); total += 1; for (const what of (await page.run(probe({ ...scene, base: bases.get(width) }, look))).out) found.set(what, [...(found.get(what) ?? []), `${width}×${height} ${scene.name} ${look.join('・')}`]); } }
  await page.run(`(async () => { const { T, button, press, wait } = tools; press(button(T.share.close), '閉じる'); await wait(0); if (document.querySelector('.notice') || document.activeElement?.getAttribute('aria-label') !== T.share.copy) throw new Error('閉じた後が違う'); })()`);
}
// 眺める（設計書 5.11）。時計を預かって、9 つの実験の、始まりと、いちばん長くとどまる所まで進める
const GAZE = `(async () => { const { T, drawn, all, one } = tools, out = [], add = (what) => out.push('眺める: ' + what), box = (e) => e.getBoundingClientRect(), hit = (a, b, m) => a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m;
  await drawn(); const d = one('dialog'), r = box(d), svg = one('dialog svg[width]'), stage = svg && box(svg); if (r.left !== 0 || r.top !== 0 || r.width !== innerWidth || r.height !== innerHeight) add('窓いっぱいでない'); if (!svg) { add('図が無い'); return out; }
  for (const e of [d, one('.gaze')]) if (e.scrollWidth > e.clientWidth || (${percent === 100} && e.scrollHeight > e.clientHeight)) add('はみ出す ' + (e.scrollWidth - e.clientWidth) + '・' + (e.scrollHeight - e.clientHeight)); if (stage.height < 110) add('図が小さすぎる ' + Math.round(stage.height));
  const parts = ['gaze-name', 'gaze-at', 'gaze-look', 'legend'].map((n) => [n, one('dialog [data-part=' + n + ']')]); for (const [n, e] of parts) { const b = box(e); if (b.height < 8 || b.left < 0 || b.right > innerWidth || b.top < 0 || (${percent === 100} && b.bottom > innerHeight) || e.scrollWidth > e.clientWidth + 1) add('文がはみ出す ' + n); } parts.forEach(([n, a], i) => { for (const [m, b] of [...parts.slice(i + 1), ['図', svg]]) if (hit(box(a), box(b), 1)) add('重なる ' + n + ' × ' + m); });
  const texts = all('dialog svg text').map((e) => [e.textContent, box(e)]); texts.forEach(([t, a], i) => { if (a.left < stage.left - 1 || a.right > stage.right + 1 || a.top < stage.top - 1 || a.bottom > stage.bottom + 2) add('字がはみ出す ' + t); for (const [u, b] of texts.slice(i + 1)) if (hit(a, b, 2.5)) add('字が重なる ' + t + ' × ' + u); }); for (const c of all('dialog [data-part=cross]').map(box)) if (texts.some(([, t]) => hit(c, t, 3))) add('✕ に字がかかる');
  if (!one('dialog [data-part=label-cash]')) add('現金の字が無い'); d.dispatchEvent(new PointerEvent('pointermove', { bubbles: true })); await drawn(); const back = all('dialog button').find((b) => b.textContent === T.gaze.back), b = box(back), on = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2); if (on !== back || b.left < 0 || b.right > innerWidth || b.height < 24) add('「戻る」に触れない');
  return out; })()`;
if (part === parts - 1) {
  await page.size(1440, 900); await page.run(`(async () => { const { T, wait, button, press } = tools, real = setInterval; window.setInterval = (f, ms) => { window.beat = f; return real(() => {}, 1e8); }; press(button(T.gaze.open), '眺める'); await wait(0); })()`);
  const seen = []; let before = null;
  for (let count = 0; count < 140; count += 1) { // 9 つの実験の始まりと終わり
    const now = await page.run(`(() => { const say = (n) => document.querySelector('dialog [data-part=' + n + ']').textContent; return [say('gaze-name'), say('gaze-at')]; })()`);
    if (before === null || now[0] !== before[0] || (now.join() === before.join() && seen.at(-1) !== now.join())) { if (seen.includes(now.join())) break; seen.push(now.join()); for (const [width, height] of SIZES) { await page.size(width, height); total += 1; for (const what of await page.run(GAZE)) found.set(what, [...(found.get(what) ?? []), `${width}×${height} ${now.join('・')}`]); } }
    before = now; await page.run(`(async () => { beat(); await tools.wait(0); })()`);
  }
  if (seen.length !== 18) found.set('眺める: 場面の数が違う', [seen.join(' | ')]);
}
// 窓の幅が小数になるとき（設計書 5.5）。画面の倍率を 1.12 にして窓を 767 にすると、幅は 767.87 になり、狭い並びと広い並びの境（768）のすぐ手前に来る。決めた寸法を渡す `size` では、整数の幅しか作れない
const edge = { 100: { window: 767, at: 768 }, 200: { window: 1535, at: 1536 } }[percent];
if (part === parts - 1 && !process.env.ONLY && edge) {
  const other = await launch({ text: (16 * percent) / 100, fast: true, more: ['--force-device-scale-factor=1.12'] }), { windowId } = await other.send('Browser.getWindowForTarget');
  await other.open(url); await other.run(TOOLS); await other.run(`(async () => { document.querySelector('header [lang=${L}]').click(); await tools.wait(0); })()`);
  if (process.env.BREAK) await other.run(`document.head.append(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(process.env.BREAK)} }))`);
  for (const scene of SCENES.filter(({ name }) => ['不足', '比べる: 足した'].includes(name))) for (const look of scene.looks) {
    await other.send('Browser.setWindowBounds', { windowId, bounds: { width: edge.window, height: 900 } }); await other.run(setup(scene)); await other.run(show(look));
    const real = await other.run(`(() => { let [a, b] = [100, 4000]; for (let i = 0; i < 40; i += 1) { const m = (a + b) / 2; if (matchMedia('(width >= ' + m + 'px)').matches) a = m; else b = m; } return a; })()`);
    if (!(real > edge.at * 0.9998 && real < edge.at)) throw new Error(`境のすぐ手前の幅にならない: ${real}`);
    total += 1; for (const what of (await other.run(probe(scene, look))).out) found.set(what, [...(found.get(what) ?? []), `幅 ${real.toFixed(2)} ${scene.name} ${look.join('・')}`]);
  }
  for (const site of other.sites) page.sites.add(site); page.errors.push(...other.errors); await other.close();
}
if (process.env.SIZES_TOO) for (const [size, measured] of sizes) console.log(size, JSON.stringify(measured));
for (const [what, where] of found) console.log(`${what}: ${where.length} 例 ${where.slice(0, 4).join(' | ')}`);
// 見るはずの数。途中で抜けたら、合格にしない
const mine = [...SCENES, ...NOTICES].filter((_, index) => index % parts === part).reduce((sum, { looks }) => sum + looks.length, 0), wanted = (mine + (part === parts - 1 ? 18 : 0)) * SIZES.length + (part === parts - 1 && !process.env.ONLY && edge ? LOOKS.length + COMPARED.length : 0);
const count = [...found.values()].flat().length, away = [...page.sites].filter((each) => each !== new URL(url).origin);
console.log(`${total} 通り（あるはず ${wanted}）、見つかったもの ${count}`, page.errors.length ? page.errors : '', `◇ ${seenSplits[0]} 個（うち、利益の中心が現金に当たる ${seenSplits[1]}）`, '通信した先', [...page.sites].join(' ')); await page.close();
process.exitCode = total === wanted && total > 0 && count + page.errors.length + away.length === 0 ? 0 : 1;
