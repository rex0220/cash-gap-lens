// 製品の画面の並びを、窓 39 通りで調べる（設計書 5.5・5.15）。見本を調べる check-layout.mjs から写して直した。
// 使い方: npm run build && npx vite preview --port 4531 --strictPort --host 127.0.0.1 を動かしておき、
//   node prototypes/phase1/check-screen.mjs [何組目] [組の数] [文字の大きさ %]
// 場面ごとに 1 回だけ操作して、その状態のまま、見え方（大きく見る図と値の欄の、3 つの組。どの図とどの欄も 1 度は出る）と、窓の大きさを変える。求める値は、エンジンの記録から別に作る。
// ONLY="1366x768 390x844" で、その窓だけを調べる。TOUCH=1 で、指で使う機械として開く。
// 道具そのものを確かめるには、BREAK に、並びを崩す CSS を書く（例: BREAK='[data-part=outcome]{visibility:hidden}'）
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { launch } from './chrome.mjs';
registerHooks({ resolve: (name, context, next) => next(name.startsWith('.') && !/\.\w+$/.test(name) ? [`${name}.ts`, `${name}/index.ts`].find((each) => existsSync(new URL(each, context.parentURL))) ?? name : name, context) }); // src/ は、拡張子を省いて書いてある
const { createRun, growthLimit, STANDARD } = await import('../../src/engine/index.ts');
const { man, TEXT: T } = await import('../../src/text/index.ts');

const SIZES = [[1920,1080],[1680,1050],[1440,900],[1366,768],[1366,650],[1280,800],[1280,720],[1280,600],[1200,600],[1199,680],[1180,820],[1024,768],[1024,680],[900,700],[820,1180],[768,1024],[768,680],[767,544],[767,543],[844,390],[740,360],[667,375],[640,360],[568,320],[480,544],[480,543],[480,320],[480,272],[479,544],[430,932],[390,844],[390,667],[390,544],[360,740],[320,568],[320,544],[390,500],[360,480],[320,480]];
if (process.env.ONLY) { const only = process.env.ONLY.split(' '); SIZES.splice(0, Infinity, ...only.map((size) => { const found = SIZES.find((each) => each.join('x') === size); if (!found) throw new Error(`窓の一覧に無い: ${size}`); return found; })); }
const [part = 0, parts = 1, percent = 100] = process.argv.slice(2).map(Number), url = process.env.URL_OF_PAGE ?? 'http://127.0.0.1:4531/', M = 10_000;
if (!(Number.isInteger(part) && part >= 0 && part < parts)) throw new Error(`何組目は、0 から ${parts - 1} まで`);

const LOOKS = [['gap', 'tables'], ['flow', 'history'], ['gap', 'limit']];
// 場面: 条件（標準と違う値）、進む先（月と取引の種類。'end' は終わり）、戻る数、範囲。番号では書かない。無ければ止まる
const G = 30 * M, loan = (amount, borrowMonth, repayMonth) => ({ amount: amount * M, borrowMonth, repayMonth });
const SCENES = [
  ['始まり', { growth: G }, [0, 'start']], ['直前', { growth: G }, [3, 'receive']], ['不足', { growth: G }, [3, 'shortage']], ['足した', { growth: G }, [3, 'top-up']],
  ['足した後に不足へ戻る', { growth: G }, [3, 'top-up'], { back: 1 }], ['6 か月目の終わり', { growth: G }, [6, 'pay-cost']], ['7 か月目', { growth: G }, [7, 'order']],
  ['36 か月', { growth: G }, 'end', { span: 36 }], ['36 か月から戻る', { growth: G }, 'end', { span: 36, back: 90 }], ['24 か月', { growth: G }, [20, 'deliver'], { span: 24 }],
  ['前金', { growth: G, advanceRate: 30 }, [6, 'advance']], ['遅らせた支払い', { growth: G, paymentLag: 1 }, [2, 'pay-cost']], ['すぐ入って、遅く払う', { receiptLag: 0, paymentLag: 1 }, [3, 'receive']],
  ['借りた', { growth: G, loan: loan(100, 3, 12) }, [3, 'borrow']], ['返した', { growth: G, loan: loan(100, 3, 12) }, [12, 'repay'], { span: 12 }],
  ['いちばん大きい数', { capital: 1000 * M, growth: 50 * M, costRate: 95, advanceRate: 50, paymentLag: 1, loan: loan(300, 1, 36) }, [36, 'deliver'], { span: 12 }],
  ['すぐ不足', { capital: 0, costRate: 95 }, [1, 'shortage']], ['返せない', { growth: G, costRate: 87, loan: loan(300, 2, 5) }, [5, 'shortage']],
  ['足した額が多い', { capital: 163 * M, growth: 50 * M, costRate: 95 }, 'end', { span: 36 }], ['先を見せない', { growth: G }, [2, 'deliver'], { ahead: false }],
].map(([name, more, to, { back = 0, span = 6, ahead = true } = {}]) => {
  const conditions = { ...STANDARD, ...more }, { records } = createRun(conditions), reached = to === 'end' ? records.length - 1 : records.findIndex((r) => r.month === to[0] && r.kind === to[1]);
  if (reached < 0) throw new Error(`場面が無い: ${name}`);
  const position = reached - back, now = records[position], shown = [6, 12, 24, 36].find((n) => n >= Math.max(span, now.month)), next = records.findIndex((r, i) => i >= reached && r.kind === 'shortage');
  // 取引の流れの、行と額。受注した注文の、新しいほうから 4 件
  const deals = records.slice(0, position + 1).filter((r) => r.kind === 'order' && r.month > Math.max(1, now.month) - 4).map(({ deal, amount }) => ({ deal, sales: man(amount), amounts: [`+${man(amount * (1 - conditions.advanceRate / 100))}`, `−${man((amount * conditions.costRate) / 100)}`], canGo: records.findIndex((r) => r.kind === 'deliver' && r.deal === deal) <= reached }));
  const limit = growthLimit(conditions), written = limit.kind === 'limit' ? T.outcome.limit.limit(man(limit.growth)) : T.outcome.limit[limit.kind]();
  const { balances, topUps } = now.state, profit = balances.sales - balances.costOfSales;
  const marks = records.filter((r, i) => r.kind === 'shortage' && r.month <= shown && (i <= reached || (ahead && i === next))).length;
  return { name, conditions, moves: records.slice(1, reached + 1).map((r) => (r.kind === 'top-up' ? 'topUp' : 'step')), back, span, ahead, marks, deals, rows: reached + 1, here: [T.month(now.month), T.kinds[now.kind], man(now.amount), man(now.state.balances.cash)], written,
    heading: T.at(now.month, now.kind), clock: T.controls.clock(now.month), whatIf: topUps ? T.controls.whatIf(man(topUps)) : null, partsText: topUps ? T.equation.parts(man(conditions.capital), man(topUps)) : null,
    amounts: [balances.cash, balances.capital, profit, balances.receivable, balances.payable, balances.advances, balances.loan].map(man), short: now.shortage && man(now.shortage.short), hasLoan: conditions.loan !== null };
});

/** ページの中で使う小さな道具 */
const TOOLS = `window.tools = (() => {
  const T = ${JSON.stringify(T, (_, value) => (typeof value === 'function' ? undefined : value))}, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), drawn = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok())));
  const all = (q, r = document) => [...r.querySelectorAll(q)], one = (q) => document.querySelector(q), button = (text) => all('button').find((b) => b.firstChild?.textContent === text), group = (name) => one('[role=group][aria-label="' + name + '"]'), knob = (name) => one('[data-knob="' + name + '"]');
  const press = (e, what) => { if (!e || e.getAttribute('aria-disabled') === 'true') throw new Error('押せない: ' + what); e.click(); };
  const pick = (name, index) => { const e = group(name).children[index]; if (e.getAttribute('aria-pressed') !== 'true') press(e, name + index); };
  const set = (e, value) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, String(value)); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  return { T, wait, drawn, all, one, button, group, knob, press, pick, set };
})()`;
const setup = ({ conditions: c, moves, back, span, ahead }) => `(async () => {
  const { T, wait, all, one, button, group, knob, press, pick, set } = tools, t = T.conditions;
  set(one('header select'), 'flat-1'); await wait(0);
  for (const [k, v] of ${JSON.stringify(['capital', 'growth', 'costRate', 'advanceRate'].map((k) => [k, c[k]]))}) { set(knob(k), v); await wait(0); }
  pick(t.receiptLag, ${c.receiptLag}); await wait(0); pick(t.paymentLag, ${c.paymentLag}); await wait(0);
  for (const [k, v] of ${JSON.stringify(Object.entries(c.loan ?? {}))}) { pick(t.loan, 1); await wait(0); set(knob(k), v); await wait(0); }
  pick(T.controls.unit, 0); await wait(0);
  for (const move of ${JSON.stringify(moves)}) { press(move === 'step' ? button(T.controls.step) : one('.story button'), move); await null; }
  await wait(0); for (let i = 0; i < ${back}; i += 1) { press(button(T.controls.stepBack), '戻る'); await null; } await wait(0);
  const figures = group(T.chooseFigure).children; if (figures[0].getAttribute('aria-pressed') !== 'true') press(figures[0], 'すき間の図'); await wait(0); const spans = [...group(T.gap.span + '（' + T.gap.months + '）').children], at = spans.find((b) => b.firstChild.textContent === '${span}'); if (at.getAttribute('aria-disabled') !== 'true') press(at, '範囲'); await wait(0);
  const show = button(T.gap.ahead); if ((show.getAttribute('aria-pressed') === 'true') !== ${ahead}) press(show, '先も見せる'); await wait(0);
})()`;
const show = ([figure, tab]) => `(async () => { const { T, wait, press, group } = tools, pick = (name, text) => { const e = [...group(name).children].find((b) => b.firstChild.textContent === text); if (e.getAttribute('aria-pressed') !== 'true') press(e, text); }; pick(T.chooseFigure, T[${JSON.stringify(figure)}].title); pick(T.values.title, T.values.tabs[${JSON.stringify(tab)}]); await wait(0); })()`;
const probe = (scene, [figure, tab]) => `(async () => {
  const { T, drawn, all, one, button, group, knob, press } = tools, want = ${JSON.stringify(scene)}, figure = '${figure}', tab = '${tab}', other = figure === 'gap' ? 'flow' : 'gap', big = ${percent > 100}, out = [], add = (what) => out.push(what), box = (e) => e.getBoundingClientRect();
  await drawn(); scrollTo(0, 0); for (const e of all('.scroll-pane')) if (!e.querySelector('.history')) e.scrollTop = 0;
  // 履歴は、開くと、ひとりでに、いまの行が見える所まで送られる。前の窓の検査が欄を送っているので、開き直して、ほかの検査が送る前に確かめる
  if (tab === 'history') { for (const each of ['limit', 'history']) { press([...group(T.values.title).children].find((b) => b.firstChild.textContent === T.values.tabs[each]), each); await drawn(); } const [a, b, h] = ['.history [aria-current]', '.values .scroll-pane', '.history thead'].map((q) => box(one(q))); if (b.height < h.height + a.height) add('履歴の欄が、1 行も見えないほど低い'); else if (a.top < h.bottom - 1.5 || a.bottom > b.bottom + 1.5) add('履歴のいまの行が、欄の中に見えない'); }
  const wide = matchMedia('(min-width: 48rem)').matches, promised = !big && (innerWidth >= 1200 ? innerHeight >= 600 : innerWidth >= 768 && innerHeight >= 680), coarse = matchMedia('(pointer: coarse)').matches;
  const hit = (a, b, m = 1) => a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m;
  // (1) はみ出し・重なり・切れ
  const over = (what) => { const d = document.documentElement.scrollWidth - innerWidth; if (d > 0) add(what + ' ' + d); }; over('横にはみ出す');
  const panels = all('header, .controls, .story, .figure, .mini, .values, .equation-panel').filter((e) => box(e).width > 0), nameOf = (e) => e.getAttribute('aria-label') ?? e.tagName; if (panels.length !== (wide ? 7 : 6)) add('欄の数が違う ' + panels.length);
  panels.forEach((a, k) => panels.slice(k + 1).forEach((b) => { if (hit(box(a), box(b))) add('欄が重なる ' + nameOf(a) + ' / ' + nameOf(b)); }));
  for (const e of [...panels, ...all('.condition, .story .scroll-pane, .values .scroll-pane, .figure-note')]) if (e.scrollWidth > e.clientWidth + 1) add('中身が横にはみ出す ' + (e.getAttribute('aria-label') ?? e.className.slice(0, 24)) + ' ' + (e.scrollWidth - e.clientWidth));
  for (const q of ['.figure', '.controls', '.equation-panel']) { const e = one(q); if (e.scrollHeight > e.clientHeight + 1) add('中身が縦にはみ出す ' + q + ' ' + (e.scrollHeight - e.clientHeight)); }
  for (const e of all('.scroll-pane')) if (e.scrollHeight > e.clientHeight + 1 && !/auto|scroll/.test(getComputedStyle(e).overflowY)) add('切れているのに、送れない ' + e.className.slice(0, 24));
  for (const e of all('.term dt, .term dd, .term dt > span')) if (e.scrollWidth > e.clientWidth + 1) add('式の欄が切れる ' + e.textContent);
  const stage = box(one('.stage')); if (stage.height < 110) add('図が小さすぎる ' + Math.round(stage.height)); if (one('.story .scroll-pane').clientHeight < 40) add('解説がつぶれる'); for (const e of all('.mini, .values')) if (box(e).width > 0 && box(e).height < (promised ? 80 : 40)) add('欄がつぶれる ' + nameOf(e) + ' ' + Math.round(box(e).height));
  if (promised) { if (document.documentElement.scrollHeight > innerHeight + 1) add('約束した高さで送る ' + (document.documentElement.scrollHeight - innerHeight)); for (const e of panels) if (box(e).bottom > innerHeight + 1) add('窓の外 ' + nameOf(e)); }
  if (!wide && !big && ((innerWidth >= 480 && innerHeight >= 272) || innerHeight >= 544)) { const [a, b] = [box(one('.story')), box(one('.figure'))], d = Math.max(a.bottom, b.bottom) - Math.min(a.top, b.top); if (d > innerHeight) add('解説と図が一度に入らない ' + Math.round(d - innerHeight)); }
  if (all('.stage svg').length !== (wide ? 2 : 1)) add('図の数が違う');
  for (const s of all('.stage svg')) { const r = box(s), texts = all('text', s), boxes = texts.map(box), size = s.closest('.mini') ? '小さい図' : '図'; boxes.forEach((b, k) => { if (b.left < r.left - 1 || b.right > r.right + 1 || b.top < r.top - 1 || b.bottom > r.bottom + 2) add(size + 'の文字がはみ出す ' + texts[k].textContent); boxes.slice(k + 1).forEach((c, j) => { if (hit(b, c, 2.5)) add(size + 'の文字が重なる ' + texts[k].textContent + ' × ' + texts[k + 1 + j].textContent); }); }); for (const e of all('circle', s)) { const b = box(e); if (b.left < r.left || b.right > r.right || b.top < r.top || b.bottom > r.bottom) add(size + 'の丸がはみ出す'); } }
  // (2) 要る操作に、本当に触れるか
  const touch = (e, what) => { if (!e) return add('操作が無い ' + what); e.scrollIntoView({ block: 'nearest' }); const b = box(e); if (b.width < 8 || b.height < 8 || b.left < -1 || b.right > innerWidth + 1) return add('見えない ' + what); const on = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2); if (!on || !(e === on || e.contains(on))) add('触れない ' + what + '（' + (on?.className?.baseVal ?? on?.className ?? '') + '）'); if (coarse && !big && (innerWidth < 768 || innerHeight < 544) && e.type !== 'range' && (b.width < 24 || b.height < 24)) add('指の的が小さい ' + what + ' ' + Math.round(b.width) + '×' + Math.round(b.height)); };
  const c = T.controls, k = T.conditions, main = [['実験', one('header select')], ['Run', button(c.run)], ['Step Back', button(c.stepBack)], ['Step', button(c.step)], ['単位', group(c.unit).lastChild], ['伸び', knob('growth')], ['入金', group(k.receiptLag).lastChild], ['図を選ぶ', group(T.chooseFigure).lastChild], ['値の欄を選ぶ', group(T.values.title).lastChild], ...(figure === 'gap' ? [['先も見せる', button(T.gap.ahead)], ['範囲', group(T.gap.span + '（' + T.gap.months + '）').lastChild]] : []), ...all('[data-part=row]').filter((e) => e.checkVisibility()).map((e) => ['流れの行 ' + e.getAttribute('aria-label'), e]), ...(tab === 'history' ? [['履歴のいまの行', one('.history [aria-current] button')]] : [])], more = [['速さ', group(c.speedIs).lastChild], ['Reset', button(c.reset)], ['直前へ', button(c.toShortage)], ...['history', 'capital', 'costRate', 'advanceRate', ...(want.hasLoan ? ['amount', 'borrowMonth', 'repayMonth'] : [])].map((n) => [n, knob(n)]), ['支払い', group(k.paymentLag).lastChild], ['借入', group(k.loan).lastChild]];
  for (const [n, e] of [...main, ...(wide ? more : [])]) touch(e, n); if (want.short) touch(one('.story button'), '元手に足す');
  if (!wide) { if (more.some(([, e]) => box(e).width > 0)) add('畳むはずの操作が出ている'); button(c.more).click(); await drawn(); for (const [n, e] of more) touch(e, '開いて ' + n); over('開くと横にはみ出す'); if (one('.controls').scrollWidth > one('.controls').clientWidth + 1) add('開くと中身がはみ出す'); button(c.more).click(); await drawn(); }
  scrollTo(0, 0); for (const e of all('.scroll-pane')) e.scrollTop = 0;
  // (3) いつも出すものと、送らずに見える約束のものが、隠れず、切れず、上に何も無く、見える所にあるか
  const shown = (what, e, text, scroll = !promised) => { if (!e) return add('見えない ' + what + '（無い）'); if (text !== undefined && !e.textContent.includes(text)) return add('見えない ' + what + '（文が違う: ' + e.textContent + '）'); if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return add('見えない ' + what + '（隠れている）'); if (scroll) e.scrollIntoView({ block: 'nearest' });
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), range = document.createRange(); while (walk.nextNode()) { range.selectNodeContents(walk.currentNode); for (const q of [...range.getClientRects()].filter((q) => q.width > 1)) { const owner = walk.currentNode.parentElement; for (let p = owner; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; const b = box(p); if (q.left < b.left - 1 || q.right > b.right + 1 || q.top < b.top - 2 || q.bottom > b.bottom + 2) return add('見えない ' + what + '（' + String(p.className.baseVal ?? p.className).slice(0, 20) + ' で切れる）'); }
      if (q.left < -1 || q.right > innerWidth + 1 || q.top < -2 || q.bottom > innerHeight + 2) return add('見えない ' + what + '（窓の外 ' + [q.left, q.right, q.top, q.bottom].map(Math.round) + '）'); const on = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2); if (!on || !(owner === on || owner.contains(on))) return add('見えない ' + what + '（上に重なる ' + String(on?.className?.baseVal ?? on?.className ?? '').slice(0, 20) + '）'); } } };
  shown('月', one('[data-part=clock]'), want.clock); if (want.whatIf) shown('仮の続き', one('[data-part=clock]'), want.whatIf); else if (one('[data-part=clock] span')) add('足していないのに、仮の続きがある');
  shown('結末の 1 行', one('[data-part=outcome]'), T.unit); all('.term').forEach((e, i) => { shown('式の額 ' + i, e.children[1], want.amounts[i]); }); if (want.partsText) shown('内訳', one('[data-part=parts]'), want.partsText); else if (one('[data-part=parts]')) add('足していないのに、内訳がある'); shown('式の単位', one('.equation [data-part=unit]'), T.unit); shown('図の単位', one('.figure .stage [data-part=unit]'), T.unit); if (figure === 'gap') shown('図の現金', one('[data-part=label-cash]'), want.amounts[0]); if (wide && other === 'flow') shown('小さい図の単位', one('.mini [data-part=unit]'), T.unit);
  scrollTo(0, 0); shown('解説の題', one('.story h3'), want.heading); if (want.short) { shown('元手に足す', one('.story button'), want.short); if (figure === 'gap') shown('図の足りない額', one('[data-part=label-short]'), want.short); }
  // 値の欄: 単位と、欄ごとの中身。履歴は、進めた後に、ひとりでに、いまの行が見える
  scrollTo(0, 0); { const pane = one('.values .scroll-pane'), where = '値の欄の', rows = all('.history tbody tr');
    if (tab === 'tables') { shown(where + '単位', one('.sheet thead th'), T.unit); if (all('.sheet').length !== 3) add('表の数が違う'); const [cash, capital, , receivable] = want.amounts, bs = all('.sheet')[1]; for (const [i, v] of [[0, cash], [1, receivable], [7, capital]]) if (all('tbody tr', bs)[i].children[1]?.textContent !== v) add('貸借対照表が違う ' + i); if (box(pane).height > 60) { pane.scrollTop = 1e6; const last = all('.sheet')[2], h = box(one('.sheets .sheet:last-child thead th')); if (h.top < box(pane).top - 1.5) add('見出しが留まっていない'); pane.scrollTop = 0; } }
    if (tab === 'limit') { shown(where + '単位', one('.values .scroll-pane p'), T.unit); if (!pane.textContent.includes(want.written)) add('上限の文が違う'); }
    if (tab === 'history') { const now = one('.history [aria-current]'); if (rows.length !== want.rows) add('履歴の行の数が違う ' + rows.length); if (want.here.some((v, i) => now.children[i].textContent !== v)) add('いまの行が違う ' + now.textContent); shown(where + '単位', one('.history thead th'), T.unit); } }
  // 取引の流れの、行と額
  for (const q of [figure === 'flow' ? '.figure' : wide ? '.mini' : null].filter(Boolean)) { const rows = all(q + ' [data-part=deal]'), say = q === '.mini' ? '小さい流れ' : '流れ'; if (rows.map((e) => e.dataset.deal).join() !== want.deals.map((d) => d.deal).join()) add(say + 'の行が違う'); const amounts = all(q + ' [data-part=amount]').map((e) => e.textContent).join(); if (amounts ? amounts !== want.deals.flatMap((d) => d.amounts).join() : q === '.figure' && !big && want.deals.length > 0) add(say + 'の額が違う ' + amounts); if (all(q + ' [data-part=row]').length !== want.deals.filter((d) => d.canGo).length) add(say + 'のボタンの数が違う'); if ((want.deals.length === 0) !== one(q).textContent.includes(T.flow.none)) add(say + 'の、行が無いときの文が違う'); }
  // (4) 不足の ✕ の数と、字に隠れないか。小さい図では、数だけ
  scrollTo(0, 0); if (wide || figure === 'gap') { const root = figure === 'gap' ? '.figure' : '.mini', stage = box(one(root + ' .stage')), marks = all(root + ' [data-part=cross]').map(box), texts = all(root + ' .stage text').map(box); if (marks.length !== want.marks) add('不足の ✕ の数が違う ' + marks.length + '（' + want.marks + '）'); for (const m of marks) { if (m.left < stage.left || m.right > stage.right || m.top < stage.top || m.bottom > stage.bottom) add('不足の ✕ がはみ出す'); if (texts.some((t) => hit(m, t, 3))) add('不足の ✕ に字がかかる'); } }
  // 押せないわけが、窓の横からはみ出さない
  for (const e of all('.why')) { e.style.display = 'block'; const b = box(e); if (b.width > 0 && (b.left < -1 || b.right > innerWidth + 1)) add('わけがはみ出す ' + e.textContent.slice(0, 8)); e.style.display = ''; }
  scrollTo(0, 0); return { out, 値: one('.values .scroll-pane').clientHeight, 小さい図: Math.round(all('.mini .stage').map((e) => box(e).height)[0]), 図: Math.round(stage.width) + '×' + Math.round(stage.height), 解説: one('.story .scroll-pane').clientHeight, 操作: Math.round(box(one('.controls')).height) };
})()`;

const page = await launch({ text: (16 * percent) / 100, fast: true }), found = new Map(), sizes = new Map(); let total = 0;
await page.size(1440, 900); await page.open(url); await page.run(TOOLS);
if (process.env.BREAK) await page.run(`document.head.append(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(process.env.BREAK)} }))`);
for (const [index, scene] of SCENES.entries()) {
  if (index % parts !== part) continue;
  await page.size(1440, 900); await page.run(setup(scene));
  for (const look of LOOKS) { await page.run(show(look)); for (const [width, height] of SIZES) {
    await page.size(width, height); const { out, ...measured } = await page.run(probe(scene, look)); total += 1;
    if (index === 0 && look === LOOKS[0]) sizes.set(`${width}×${height}`, measured);
    for (const what of out) found.set(what, [...(found.get(what) ?? []), `${width}×${height} ${scene.name} ${look.join('・')}`]);
  } }
}
if (process.env.SIZES_TOO) for (const [size, measured] of sizes) console.log(size, JSON.stringify(measured));
for (const [what, where] of found) console.log(`${what}: ${where.length} 例 ${where.slice(0, 4).join(' | ')}`);
console.log(`${total} 通り、見つかったもの ${[...found.values()].flat().length}`, page.errors.length ? page.errors : '', '通信した先', [...page.sites].join(' ')); await page.close();
