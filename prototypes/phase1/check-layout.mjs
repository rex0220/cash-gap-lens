// 並びの見本（layout.html）を、窓 39 通りで調べる（設計書 付録 D）。Array Lens の同じ道具から写して直した。
// 使い方: node prototypes/phase1/check-layout.mjs [何組目] [組の数] [文字の大きさ %]。4 組に分けて並べると早い
import { launch } from './chrome.mjs';
const SIZES = [[1920,1080],[1680,1050],[1440,900],[1366,768],[1366,650],[1280,800],[1280,720],[1280,600],[1200,600],[1199,680],[1180,820],[1024,768],[1024,680],[900,700],[820,1180],[768,1024],[768,680],[767,544],[767,543],[844,390],[740,360],[667,375],[640,360],[568,320],[480,544],[480,543],[480,320],[480,272],[479,544],[430,932],[390,844],[390,667],[390,544],[360,740],[320,568],[320,544],[390,500],[360,480],[320,480]];
const [part = 0, parts = 1, percent = 100] = process.argv.slice(2).map(Number);
const probe = `(() => {
  const NEED = { always: ['run', 'back', 'step', 'units', 'scene', 'figs', 'comparing', 'big', 'story', 'tabs', 'vb', 'meters', 'clock', 'outcome', 's-growth', 's-receiptLag'], more: ['speeds', 'reset', 'toShort', 'hist', 's-capital', 's-costRate', 's-advanceRate', 's-paymentLag', 's-loan'], wide: ['m1'], loan: ['s-amount', 's-borrowMonth', 's-repayMonth'] };
  const out = {}; let count = 0; const heights = {}; const big = ${percent > 100};
  const add = (what, where) => { (out[what] ??= []).push(where); }; const box = (e) => e.getBoundingClientRect();
  const promised = !big && (innerWidth >= 1200 ? innerHeight >= 600 : innerWidth >= 768 && innerHeight >= 680);
  const hit = (a, b, m = 1) => a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m;
  const base = EXP.get('flat-1').conditions, cond = (more) => ({ ...base, ...more });
  // 位置は、数か、記録の数を渡すと番号を返す関数。to は着いたことのある所（省けば、いまと同じ）
  // 場面は、月と取引の種類で探す。番号で書くと、違う場面を調べていても気づかない。無ければ止まる
  const at = (month, kind) => (n, r) => { const i = r.records.findIndex((x) => x.month === month && x.kind === kind); if (i < 0) throw new Error('場面が無い ' + month + ' ' + kind); return i; };
  const BAD = cond({ growth: 30 * M, costRate: 87, loan: { amount: 300 * M, borrowMonth: 2, repayMonth: 5 } });
  const SCENES = [
    ['始まり', 'growing-1', 0], ['直前', 'growing-1', at(3, 'receive')], ['不足', 'growing-1', at(3, 'shortage')], ['足した', 'growing-1', at(3, 'top-up')], ['足した後に不足へ戻る', 'growing-1', at(3, 'top-up'), { back: 1 }], ['納品', 'advance-1', at(3, 'deliver')], ['12 か月', 'loan-1', at(12, 'repay'), { span: 12 }], ['36 か月', 'growing-1', (n) => n - 1, { span: 36 }], ['36 か月、比べていない', 'growing-1', (n) => n - 1, { span: 36, off: true }], ['「前」が無い', 'flat-1', at(2, 'pay-cost')], ['前金', 'advance-1', at(6, 'advance')], ['遅らせた支払い', 'late-payment-1', at(2, 'pay-cost')], ['「前」だけの分かれ目', 'late-payment-1', at(1, 'deliver')], ['借りた', 'loan-1', at(3, 'borrow')], ['入金', 'early-receipt-1', at(3, 'receive')],
    ['いちばん大きい数', cond({ capital: 1000 * M, growth: 50 * M, costRate: 95, advanceRate: 50, receiptLag: 2, paymentLag: 1, loan: { amount: 300 * M, borrowMonth: 1, repayMonth: 36 } }), (n) => n - 2, { span: 12, before: cond({ capital: 0, growth: 50 * M, costRate: 95 }) }],
    ['すぐ不足', cond({ capital: 0, costRate: 95 }), at(1, 'shortage'), { before: cond({ capital: 1000 * M, growth: 7 * M, costRate: 83, advanceRate: 20, receiptLag: 1, paymentLag: 1, loan: { amount: 77 * M, borrowMonth: 5, repayMonth: 9 } }) }],
    ['返せない', BAD, at(5, 'shortage'), { before: cond({ growth: 30 * M }) }], ['返せない所から戻った', BAD, at(5, 'shortage'), { back: 3 }],
    ['「前」と同じ所で不足', 'growing-1', at(3, 'shortage'), { keep: true }], ['「前」とほぼ同じ所で不足', cond({ growth: 30 * M, costRate: 81 }), at(3, 'shortage'), { before: cond({ growth: 30 * M }) }],
    ['足した額が多い', cond({ capital: 163 * M, growth: 50 * M, costRate: 95 }), (n) => n - 1, { span: 36, before: cond({}) }],
  ];
  for (const lang of ['ja', 'en']) for (const [name, what, at0, more = {}] of SCENES) for (const f of ['gap', 'flow']) for (const now of ['tables', 'versus', 'history', 'limit']) {
    if (typeof what === 'string') open(what); else { session = { run: runOf(what), before: more.before ? runOf(more.before) : null, position: 0, reached: 0 }; comparing = Boolean(more.before); }
    const p = typeof at0 === 'function' ? at0(session.run.records.length, session.run) : at0; session = { ...session, position: p - (more.back ?? 0), reached: p }; span = more.span ?? 6; if (more.off) comparing = false; if (more.keep) session.before = session.run;
    L = lang; fig = f; tab = now; draw(); count += 1; const at = [lang, name, f, now].join(' ');
    if (document.documentElement.scrollWidth > innerWidth) add('横にはみ出す ' + (document.documentElement.scrollWidth - innerWidth), at);
    const panels = [...document.querySelectorAll('header, #ops, .story, .figure, .mini, .metersp, .values')].filter((e) => box(e).width > 0);
    panels.forEach((a, k) => panels.slice(k + 1).forEach((b) => { if (hit(box(a), box(b))) add('欄が重なる ' + a.className + ' / ' + b.className, at); }));
    for (const e of [...panels, document.querySelector('#vb'), document.querySelector('#story'), ...document.querySelectorAll('.sl')]) if (e.scrollWidth > e.clientWidth + 1) add('中身が横にはみ出す ' + (e.id || e.className) + ' ' + (e.scrollWidth - e.clientWidth), at);
    for (const e of document.querySelectorAll('.term .n, .term .v, .term .p')) if (e.scrollWidth > e.clientWidth + 1) add('式の欄が切れる ' + e.className, at + ' ' + e.textContent);
    const wide = matchMedia('(min-width: 48rem)').matches, hasLoan = Boolean(session.run.conditions.loan), seenAll = (ids, what) => { for (const id of ids) { const b = box(document.getElementById(id)); if (b.width < 8 || b.height < 8 || b.left < -1 || b.right > innerWidth + 1) add(what + id, at); } };
    const rest = [...NEED.more, ...(hasLoan ? NEED.loan : [])]; seenAll([...NEED.always, ...(f === 'gap' ? ['ahead', 'spans'] : []), ...(wide ? [...rest, ...NEED.wide] : ['more'])], '見えない ');
    if (!wide) { document.querySelector('#ops').classList.remove('closed'); seenAll(rest, '開いても見えない '); const o = document.querySelector('#ops'); if (o.scrollWidth > o.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth) add('開くと横にはみ出す', at); document.querySelector('#ops').classList.add('closed'); }
    const m = document.querySelector('.metersp'); if (m.scrollHeight > m.clientHeight + 1) add('式の欄が縦に切れる', at);
    if (!promised && !big && ((innerWidth >= 480 && innerHeight >= 272) || innerHeight >= 544)) { const [a, b] = [box(document.querySelector('.story')), box(document.querySelector('.figure'))]; const d = Math.max(a.bottom, b.bottom) - Math.min(a.top, b.top); if (d > innerHeight) add('解説と図が一度に入らない ' + Math.round(d - innerHeight), at); }
    const tall = box(document.querySelector('#big')).height; if (tall < 110) add('図が小さすぎる ' + Math.round(tall), at);
    if (document.querySelector('.story').clientHeight < 60) add('解説がつぶれる', at);
    if (wide && box(document.querySelector('#m1')).height < 60) add('小さい図がつぶれる ' + Math.round(box(document.querySelector('#m1')).height), at);
    if (box(document.querySelector('#vb')).height < 60) add('値の欄がつぶれる ' + Math.round(box(document.querySelector('#vb')).height), at);
    // いつも出すもの（UI-06・09）。単位と、足した元手の内訳
    const added = session.run.records[session.position].state.topUps; if (!document.querySelector('.unit')?.textContent.includes(T[L].yen)) add('式の欄に単位が無い', at); if (now !== 'versus' || comparing) if (!document.querySelector('#vb').textContent.includes(T[L].yen)) add('値の欄に単位が無い', at); if (![...document.querySelectorAll('#big text')].some((e) => e.textContent === T[L].yen)) add('図に単位が無い', at);
    if ((added > 0) !== document.querySelector('#clock').textContent.includes(T[L].whatIf(YEN[L](added)))) add('仮の続きの出し方が違う', at); if (added && !document.querySelector('#meters').textContent.includes(T[L].parts(YEN[L](session.run.conditions.capital), YEN[L](added)))) add('足した元手の内訳が無い', at);
    // いつも出すものの文字が、本当に見えるか。表示の状態、欄による切れ、上に重なるもの。送って読む所は、送ってから
    const shown = (name, e, want, scroll) => { if (!e) return add('見えない文字 ' + name + '（無い）', at); const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let whole = '', nodes = []; while (w.nextNode()) { nodes.push([w.currentNode, whole.length]); whole += w.currentNode.data; } const i = whole.indexOf(want); if (i < 0) return add('見えない文字 ' + name + '（文が無い）', at);
      if (scroll) e.scrollIntoView({ block: 'nearest' }); const pick = (k) => { const [n, o] = nodes.findLast(([, o]) => o <= k); return [n, k - o]; }, r = document.createRange(); r.setStart(...pick(i)); const [n2, o2] = pick(i + want.length - 1); r.setEnd(n2, o2 + 1); const owner = r.startContainer.parentElement;
      if (!owner.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return add('見えない文字 ' + name + '（隠れている）', at);
      for (const q of [...r.getClientRects()].filter((q) => q.width > 1)) { for (let p = owner; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.overflowX === 'visible' && c.overflowY === 'visible') continue; const b = box(p); if (q.left < b.left - 1 || q.right > b.right + 1 || q.top < b.top - 2 || q.bottom > b.bottom + 2) return add('見えない文字 ' + name + '（' + (p.id || p.className || p.tagName) + ' で切れる）', at); }
        if (q.left < -1 || q.right > innerWidth + 1 || q.top < -1 || q.bottom > innerHeight + 1) return add('見えない文字 ' + name + '（窓の外）', at);
        const on = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2); if (!on || !(owner.contains(on) || on.contains(owner))) return add('見えない文字 ' + name + '（' + (on?.id || on?.className?.baseVal || on?.className || on?.tagName) + ' が上にある）', at); } };
    const sc = !promised, num = YEN[L](added); shown('結末の単位', document.querySelector('#outcome'), T[L].yen, sc); shown('式の単位', document.querySelector('.unit'), T[L].yen, sc); shown('図の単位', [...document.querySelectorAll('#big text')].find((e) => e.textContent === T[L].yen), T[L].yen, sc);
    if (now !== 'versus' || comparing) shown('値の欄の単位', document.querySelector('#vb'), T[L].yen, sc);
    for (const k of ['cash', 'capital']) shown('式の額 ' + k, document.querySelectorAll('#meters .v')[k === 'cash' ? 0 : 1], YEN[L](session.run.records[session.position].state.balances[k]), sc);
    if (added) { shown('仮の続き', document.querySelector('#clock'), T[L].whatIf(num), sc); shown('内訳', document.querySelector('#meters .parts'), T[L].parts(YEN[L](session.run.conditions.capital), num), sc); } scrollTo(0, 0); document.querySelector('#vb').scrollTop = 0;
    // 不足の印。着いたことのある不足と、先の 1 つに ✕ がある。「前」の丸付き ✕ と、12 ピクセルより近づかない。字に隠れない
    if (f === 'gap') { const g = document.querySelector('#big'), all = [...g.querySelectorAll('[data-mark]')].map((e) => ({ ring: e.dataset.mark === 'before', x: Number(e.dataset.x), y: Number(e.dataset.y), e })), R = session.run.records, eff = spanNow(), next = R.findIndex((r, i) => i >= session.reached && r.kind === 'shortage'), want = R.filter((r, i) => r.kind === 'shortage' && r.month <= eff && (i <= session.reached || (ahead && i === next))).length;
      if (all.filter((m) => !m.ring).length !== want) add('不足の ✕ の数が違う', at); const B = comparing && session.before, first = B && B.firstShortage !== null && B.records[B.firstShortage].month <= eff; if (Boolean(first) !== (all.filter((m) => m.ring).length === 1)) add('「前」の不足の印が違う', at);
      const o = box(g.querySelector('svg')); for (const m of all.filter((m) => m.ring)) { if (all.some((q) => !q.ring && Math.hypot(q.x - m.x, q.y - m.y) < 12)) add('2 つの不足の印が重なる', at); if (m.y < 8 || m.y > o.height - 8 || m.x < 8 || m.x > o.width - 8) add('「前」の不足の印がはみ出す', at); if ([...g.querySelectorAll('text')].map(box).some((t) => t.left < o.left + m.x + 5 && t.right > o.left + m.x - 5 && t.top + 2 < o.top + m.y + 5 && t.bottom - 2 > o.top + m.y - 5)) add('「前」の不足の印に字がかかる', at); } }
    // 必ず要るボタン。欄の中で送れば、本当に触れるか。約束した窓では、題・±の行・「足して続ける」は、送らずに見える
    const touch = (q) => { const e = document.querySelector(q); if (!e || box(e).width < 24 || box(e).height < 18) return add('ボタンが無い ' + q, at); e.scrollIntoView({ block: 'nearest' }); const r = box(e), on = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (on !== e && !e.contains(on)) add('ボタンに触れない ' + q, at); };
    const pane = document.querySelector('#story'), first = ['#story h3', '#story .moved']; if (session.run.records[session.position].kind === 'shortage') { first.push('#topup'); for (const q of ['#topup', ...session.run.records[session.position].state.receivables.map((l) => '#story [data-deal="' + l.deal + '"]')]) touch(q); }
    if (now === 'versus') { for (const q of ['#keep', ...(comparing || !session.before ? [] : ['#compareOn']), ...Object.entries(splitsNow()).filter(([, d]) => d).map(([w]) => '#vb [data-split="' + w + '"]')]) touch(q); } pane.scrollTop = 0; document.querySelector('#vb').scrollTop = 0; scrollTo(0, 0);
    if (promised) for (const q of first) if (box(document.querySelector(q)).bottom > box(pane).bottom + 1) add('送らないと見えない ' + q, at);
    // 解説で、送らないと読めない高さ
    const st = document.querySelector('#story'), over = st.scrollHeight - st.clientHeight; if (promised && over > 1) heights['解説の送り'] = Math.max(heights['解説の送り'] ?? 0, over);
    if (promised) { if (document.documentElement.scrollHeight > innerHeight + 1) add('約束した高さで送る ' + (document.documentElement.scrollHeight - innerHeight), at); for (const e of panels) if (box(e).bottom > innerHeight + 1) add('窓の外 ' + (e.id || e.className), at); }
    for (const svg of document.querySelectorAll('.box svg')) { const r = box(svg); if (r.width === 0) continue; const texts = [...svg.querySelectorAll('text')], boxes = texts.map(box);
      boxes.forEach((b, k) => { if (b.left < r.left - 1 || b.right > r.right + 1 || b.top < r.top - 1 || b.bottom > r.bottom + 2) add('図の文字がはみ出す ' + svg.parentNode.id, at + ' ' + texts[k].textContent); boxes.slice(k + 1).forEach((c, j) => { if (hit(b, c, 2.5)) add('図の文字が重なる ' + svg.parentNode.id, at + ' ' + texts[k].textContent + ' × ' + texts[k + 1 + j].textContent); }); }); }
    if (name === '不足' && f === 'gap' && now === 'tables' && lang === 'ja') { const c = box(document.querySelector('#big')); Object.assign(heights, { page: document.documentElement.scrollHeight, 図: Math.round(c.width) + '×' + Math.round(c.height), 小さい図: Math.round(box(document.querySelector('#m1')).height), 解説: st.clientHeight, 値: Math.round(box(document.querySelector('#vb')).height), 操作: Math.round(box(document.querySelector('#ops')).height) }); }
  }
  return { count, heights, out: Object.entries(out).map(([k, v]) => [k, v.length, v.slice(0, 3)]) };
})()`;
const page = await launch({ text: (16 * percent) / 100, fast: true }); let total = 0, bad = 0;
for (const [i, [w, h]] of SIZES.entries()) {
  if (i % parts !== part) continue;
  await page.size(w, h); await page.open(new URL('./layout.html', import.meta.url).href);
  const { count, heights, out } = await page.run(probe); total += count; console.log(`${w}×${h} ${JSON.stringify(heights)}`);
  for (const [k, n, v] of out) { bad += n; console.log(`   ${k}: ${n} 例 ${v.join(' | ')}`); }
}
console.log(`${total} 通り、見つかったもの ${bad}`, page.errors); await page.close();
