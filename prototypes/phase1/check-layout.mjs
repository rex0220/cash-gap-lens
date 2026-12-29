// 並びの見本（layout.html）を、窓 39 通りで調べる（設計書 付録 D）。Array Lens の同じ道具から写して直した。
// 使い方: node prototypes/phase1/check-layout.mjs [何組目] [組の数] [文字の大きさ %]。6 組に分けて並べると早い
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
  const SCENES = [
    ['始まり', 'growing-1', 0], ['直前', 'growing-1', 9], ['不足', 'growing-1', 10], ['足した', 'growing-1', 11], ['納品', 'advance-1', 9], ['12 か月', 'loan-1', 58, { span: 12 }], ['36 か月', 'growing-1', (n) => n - 1, { span: 36 }], ['前金', 'advance-1', 24], ['支払いの後', 'late-payment-1', 2], ['借りた', 'loan-1', 12],
    ['いちばん大きい数', cond({ capital: 1000 * M, growth: 50 * M, costRate: 95, advanceRate: 50, receiptLag: 2, paymentLag: 1, loan: { amount: 300 * M, borrowMonth: 1, repayMonth: 36 } }), (n) => n - 2, { span: 12, before: cond({ capital: 0, growth: 50 * M, costRate: 95 }) }],
    ['すぐ不足', cond({ capital: 0, costRate: 95 }), 3, { before: cond({ capital: 1000 * M, growth: 7 * M, costRate: 83, advanceRate: 20, receiptLag: 1, paymentLag: 1, loan: { amount: 77 * M, borrowMonth: 5, repayMonth: 9 } }) }],
    ['返せない', cond({ growth: 30 * M, costRate: 87, loan: { amount: 300 * M, borrowMonth: 2, repayMonth: 5 } }), (n, r) => r.firstShortage, { back: true }],
  ];
  for (const lang of ['ja', 'en']) for (const [name, what, at0, more = {}] of SCENES) for (const f of ['gap', 'flow']) for (const now of ['tables', 'versus', 'history', 'limit']) {
    if (typeof what === 'string') open(what); else { session = { run: runOf(what), before: more.before ? runOf(more.before) : null, position: 0, reached: 0 }; comparing = Boolean(more.before); }
    const p = typeof at0 === 'function' ? at0(session.run.records.length, session.run) : at0; session = { ...session, position: more.back ? Math.max(0, p - 3) : p, reached: p }; span = more.span ?? 6;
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
    if (innerWidth < 768 && !big && ((innerWidth >= 480 && innerHeight >= 272) || innerHeight >= 544)) { const [a, b] = [box(document.querySelector('.story')), box(document.querySelector('.figure'))]; const d = Math.max(a.bottom, b.bottom) - Math.min(a.top, b.top); if (d > innerHeight) add('解説と図が一度に入らない ' + Math.round(d - innerHeight), at); }
    const tall = box(document.querySelector('#big')).height; if (tall < 110) add('図が小さすぎる ' + Math.round(tall), at);
    if (document.querySelector('.story').clientHeight < 60) add('解説がつぶれる', at);
    if (wide && box(document.querySelector('#m1')).height < 60) add('小さい図がつぶれる ' + Math.round(box(document.querySelector('#m1')).height), at);
    if (box(document.querySelector('#vb')).height < 60) add('値の欄がつぶれる ' + Math.round(box(document.querySelector('#vb')).height), at);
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
