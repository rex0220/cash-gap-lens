// スマートフォンの条件（mobile、DPR 3、指）で、公開する形の画面を開き、指だけで操作する（UI-13、設計書 5.14・5.15、付録 B.11）。本物のスマートフォンの代わりにはならない。Array Lens の同じ名前の道具から写して直した
// 使い方: 公開する形で配り（serve-site.mjs）、 node prototypes/phase1/check-touch.mjs [何組目] [組の数]
import { launch } from './chrome.mjs';
const SITE = process.env.SITE ?? 'http://127.0.0.1:4532/cash-gap-lens/', page = await launch(), q = JSON.stringify; let good = 0, bad = 0;
const [part, parts] = [process.argv[2] ?? 0, process.argv[3] ?? 1].map(Number), PHONES = [[390, 844], [844, 390], [360, 740]].filter((_, i) => i % parts === part), EACH = 31; // 1 つの窓で見る数
if (PHONES.length === 0) throw new Error(`見る窓が無い: ${part} 組目（${parts} 組のうち、0 から数えて）`);
const rest = (ms) => new Promise((ok) => setTimeout(ok, ms));
const same = (what, now, want) => { if (q(now) === q(want)) good += 1; else { bad += 1; console.log(`✗ ${what}: ${q(now)}（あるはず: ${q(want)}）`); } };
const see = (code) => page.run(`(() => { const all = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length > 0), named = (n) => all('button').find((b) => b.firstChild?.textContent === n || b.getAttribute('aria-label') === n), knob = (k) => document.querySelector('[data-knob=' + k + ']'), where = () => knob('history').getAttribute('aria-valuetext'), middle = (e) => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }; ${code} })()`);
const touch = async (type, points) => { await page.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) }); await rest(16); };
const tap = async ([x, y]) => { await touch('touchStart', [[x, y]]); await touch('touchEnd', []); await rest(90); };
const drag = async ([x, y], [dx, dy], steps = 12) => { await touch('touchStart', [[x, y]]); for (let i = 1; i <= steps; i += 1) await touch('touchMove', [[x + (dx * i) / steps, y + (dy * i) / steps]]); await touch('touchEnd', []); await rest(250); };
/** 見える所まで送ってから、触れる。ほかのものが上にあったら、止まる */
const pressAt = async (find, what) => { const at = await see(`const b = ${find}; if (!b) return null; b.scrollIntoView({ block: 'center' }); const at = middle(b), top = document.elementFromPoint(...at); return b === top || b.contains(top) ? at : 'ほかのものが上にある'`); if (!Array.isArray(at)) throw new Error(`${at ?? '無い'}: ${what}`); await rest(30); await tap(at); };
const press = (name) => pressAt(`named(${q(name)})`, name);
try {
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  for (const [width, height] of PHONES) {
    const at = `${width}×${height}`; await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 3, mobile: true });
    await page.open('about:blank'); await page.open(SITE); await see(`localStorage.setItem('cash-gap-lens-language', 'ja'); location.reload()`); await rest(700);
    same(`${at} 幅は端末の幅。横にはみ出さず、縮めて出ない`, await see(`return [innerWidth, document.documentElement.scrollWidth <= innerWidth, visualViewport.scale]`), [width, true, 1]);
    const isFolded = await see(`return all('.controls button[aria-expanded=false]').length > 0`); if (isFolded) await pressAt(`all('.controls button[aria-expanded=false]')[0]`, '開く');
    // 狭い窓では、解説の欄の Step と ◀ を、ページを送らずに、続けて押せる（UI-22）。広い窓には、無い
    const isNarrow = width < 768, walk = (n) => `[...document.querySelectorAll('.walk button')][${n}]`; same(`${at} 解説の欄の Step は、狭い窓だけ`, await see(`return all('.walk button').map((b) => [b.getAttribute('aria-label') ?? b.textContent, b.getBoundingClientRect().height >= 24])`), isNarrow ? [['◀ Step Back', true], ['Step ▶', true]] : []);
    if (isNarrow) await see(`document.querySelector('.story').scrollIntoView({ block: 'start' })`); await rest(60);
    { const spots = isNarrow ? await see(`return [middle(${walk(0)}), middle(${walk(1)})]`) : null, from = await see('return scrollY'); for (let i = 0; i < 3; i += 1) { if (spots) await tap(spots[1]); else await press('Step ▶'); } const gone = await see('return where()'), stay = await see('return scrollY');
      same(`${at} 同じ所を 3 回触れると、3 件進み、ページは動かない`, [gone, !isNarrow || stay === from], ['1 か月目・原価の支払い', true]); for (let i = 0; i < 3; i += 1) { if (spots) await tap(spots[0]); else await press('◀ Step Back'); } same(`${at} ◀ を 3 回で、始まりに戻る`, [await see('return where()'), !isNarrow || (await see('return scrollY')) === from], ['始まり', true]); }
    // 1 件ずつ進めて不足まで行き、原因の納品へ戻り、足して続ける
    for (let i = 0; i < 12; i += 1) await press('Step ▶'); same(`${at} 不足で止まる`, await see('return where()'), '3 か月目・原価の支払いで不足');
    await pressAt(`all('button').find((b) => /の納品（130）へ/.test(b.textContent))`, '納品へ'); same(`${at} 原因の納品へ`, await see('return where()'), '2 か月目・納品');
    await press('足りなくなる直前へ'); same(`${at} 直前へ`, (await see('return where()')).startsWith('3 か月目'), true);
    await press('Step ▶'); same(`${at} 狭い窓の不足では、足りない理由の 1 文が、足すボタンより先に見える`, await see(`const pane = document.querySelector('.story .scroll-pane').getBoundingClientRect(), [a, b] = [document.querySelector('.told-first [data-part=paragraph]'), document.querySelector('.entry button')].map((e) => e.getBoundingClientRect()); return [!${isNarrow} || (a.top >= pane.top && a.bottom <= pane.bottom), b.bottom <= pane.bottom, !${isNarrow} || a.bottom <= b.top]`), [true, true, true]); await pressAt(`all('button').find((b) => b.textContent.includes('元手に足して続ける'))`, '足して続ける'); same(`${at} 足して続ける`, await see('return where()'), '3 か月目・足した元手（原価の支払い）');
    // 伸びのつまみを、指で左へ動かす。結末の 1 行が変わり、始まりに戻る
    const from = await see(`const i = knob('growth'); i.scrollIntoView({ block: 'center' }); const b = i.getBoundingClientRect(), part = (i.value - i.min) / (i.max - i.min); return [b.left + 8 + (b.width - 16) * part, b.top + b.height / 2]`), end = await see(`return document.querySelector('[data-part=outcome]').textContent`); await rest(50);
    await drag(from, [-40, 0]); const growth = await see(`return Number(knob('growth').value) / 10000`);
    same(`${at} つまみが、指に付いてくる`, [growth < 30 && growth >= 0, await see('return where()'), (await see(`return document.querySelector('[data-part=outcome]').textContent`)) !== end], [true, '始まり', true]);
    // 開発が長い会社: 1 か月ずつ 5 回で不足。作りかけの注文と、入金を待つ注文へ、押して移る。取引の流れの、まだ納品していない行も（STP-04、UI-15・16）
    await see(`const s = document.querySelector('header select'); s.value = 'long-1'; s.dispatchEvent(new Event('change', { bubbles: true }))`); await rest(80); same(`${at} 開発が長い会社`, await see(`return [where(), knob('developmentMonths').getAttribute('aria-valuetext')]`), ['始まり', '4 か月']);
    // 実験を選ぶと、結末が伏せられる。「結末を見る」に触れると、その場で出る（UI-19）
    const veiled = () => see(`return [all('button.reveal').length, document.querySelector('[data-part=outcome]').textContent.includes('足りない')]`); same(`${at} 選んだばかりは、伏せてある`, await veiled(), [1, false]); await press('結末を見る'); same(`${at} 「結末を見る」に触れると、結末が出る`, [...await veiled(), await see('return where()')], [0, true, '始まり']);
    await press('1 か月'); for (let i = 0; i < 5; i += 1) await press('Step ▶'); same(`${at} 代金が入る前に、不足で止まる`, await see('return where()'), '5 か月目・原価の支払いで不足');
    const lot = (group, name) => pressAt(`all('.entry .lots').find((e) => e.textContent.startsWith('${group}'))?.querySelectorAll('button').values().find((b) => b.textContent === '${name}')`, name);
    await lot('作りかけの注文', '4 か月目（40）'); same(`${at} 作りかけの注文を受けた所へ`, await see('return where()'), '4 か月目・受注'); await press('足りなくなる直前へ'); await press('Step ▶'); await lot('入金を待つ注文', '1 か月目（100）'); same(`${at} 入金を待つ注文の納品へ`, await see('return where()'), '4 か月目・納品');
    await press('取引の流れ'); const rows = await see(`return [all('.figure [data-part=row]').length, all('.figure [data-deal]').length, Math.min(...all('.figure [data-part=row]').map((e) => e.getBoundingClientRect().height))]`); same(`${at} 4 件の行が、どれも 24 ピクセル以上で、押せる`, [rows[0], rows[1], rows[2] >= 24], [4, 4, true]); // 押せなくなるのは、844×390 の開発 6 か月（付録 B.15）
    await pressAt(`all('.figure [data-part=row]')[2]`, '3 か月目の行'); same(`${at} まだ納品していない行は、受けた所へ`, await see('return where()'), '3 か月目・受注'); await press('すき間の図');
    // 開発のつまみを、指で右の端へ。6 か月になり、始まりに戻る
    { const from = await see(`const i = knob('developmentMonths'); i.scrollIntoView({ block: 'center' }); const b = i.getBoundingClientRect(), part = (i.value - i.min) / (i.max - i.min); return [b.left + 8 + (b.width - 16) * part, b.top + b.height / 2, b.width]`); await rest(50); await drag(from.slice(0, 2), [from[2] * 0.45, 0]); same(`${at} 開発のつまみを、指で右の端へ`, await see(`return [knob('developmentMonths').getAttribute('aria-valuetext'), where()]`), ['6 か月', '始まり']); }
    // 行が低くて、額の字も、押せる行も無い窓（844×390 の開発 6 か月）でも、注文ごとの、その月の原価は、解説を送れば読める（UI-15、P40）
    for (let i = 0; i < 6; i += 1) await press('Step ▶'); await press('1 件'); await press('◀ Step Back'); await press('◀ Step Back'); await press('取引の流れ');
    same(`${at} 開発 6 か月の、注文ごとの原価を、解説で読める`, await see(`const p = all('.story [data-part=paragraph]').find((e) => e.textContent.includes('内訳')); p?.scrollIntoView({ block: 'center' }); return [where(), all('.figure [data-deal]').length, all('.figure [data-part=row]').length, p?.textContent, p !== undefined && p.contains(document.elementFromPoint(...middle(p)))]`), ['6 か月目・開発を進める', 6, width === 844 ? 0 : 6, 'この月の原価の内訳は、1 か月目の注文が 13.35、2 か月目が 13.33、3 か月目が 13.33、4 か月目が 13.33、5 か月目が 13.33、6 か月目が 13.33。', true]);
    await press('すき間の図'); await press('Reset');
    // 遅れる代金（UI-23）。「無し」の間は、月数の所に触れると、わけが出る。選ぶと、月数を選べる。欄の上に、ほかのものが無い
    await press('—'); same(`${at} 「—」に触れると、わけが出る`, await see(`const e = knob('delay-months'), why = e.parentElement.querySelector('.why') ?? document.getElementById(e.getAttribute('aria-describedby')), b = why.getBoundingClientRect(); return [e.getAttribute('aria-disabled'), why.textContent, b.width > 0 && b.left >= 0 && b.right <= innerWidth && why.checkVisibility({ opacityProperty: true, visibilityProperty: true })]`), ['true', '遅れる代金を選ぶと、決められる。', true]);
    await see(`const s = document.querySelector('header select'); s.value = 'delay-first-1'; s.dispatchEvent(new Event('change', { bubbles: true }))`); await rest(80); same(`${at} 1 か月目の代金の遅れ: 2 つの欄が、指の大きさで、上に何も無い`, await see(`return ['delay-deal', 'delay-months'].map((k) => { const e = knob(k); e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [e.value, b.width >= 24 && b.height >= 24, document.elementFromPoint(...middle(e)) === e]; })`), [['1', true, true], ['1', true, true]]);
    await press('1 か月'); for (let i = 0; i < 3; i += 1) await press('Step ▶'); await pressAt(`all('button').find((b) => b.textContent === '1 か月目の納品（100、遅れ）へ')`, '遅れた代金の納品へ'); same(`${at} 不足から、遅れた代金の納品へ`, await see('return where()'), '1 か月目・納品'); await press('1 件'); await press('Reset');
    // 図の上で縦に動かすと、ページだけが送られる
    await see(`document.querySelector('.figure [role=img]').scrollIntoView({ block: 'center' })`); await rest(60);
    const [spot, isOn, room, top] = await see(`const at = middle(document.querySelector('.figure [role=img]')); return [at, document.elementFromPoint(...at)?.closest('.figure') !== null, document.documentElement.scrollHeight - innerHeight - scrollY, scrollY]`), stay = await see('return where()');
    same(`${at} 指を置くのは図の上で、ページは送れる`, [isOn, room > 60], [true, true]); await drag(spot, [0, -120]); same(`${at} 図の上で縦に動かすと、ページだけが送られる`, [(await see('return scrollY')) - top > 20, await see('return where()')], [true, stay]);
    // 動かす、止める、眺める、戻る、案内
    await press('▶ Run'); await rest(300); await press('⏸ Pause'); same(`${at} 動いて、止まる`, await see(`return [where() !== '始まり', named('▶ Run') !== undefined]`), [true, true]);
    await press('⛶ 眺める'); await rest(200); same(`${at} 眺めるは、窓いっぱい`, await see(`const r = document.querySelector('dialog').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]`), [width, height]);
    await rest(3400); const out = await see(`return middle(document.querySelector('dialog button'))`); await tap(out); same(`${at} 消えている「戻る」に触れると、初めは出すだけ`, await see(`return document.querySelector('dialog') !== null`), true); await tap(out); same(`${at} もう 1 回で、戻る`, await see(`return document.querySelector('dialog') === null`), true);
    await press('使い方'); await drag(await see(`return middle(document.querySelector('[role=tabpanel]'))`), [0, -100]); same(`${at} 案内の中身を、指で送れる`, await see(`return document.querySelector('[role=tabpanel]').scrollTop > 20`), true);
    await press('閉じる'); same(`${at} 案内が閉じる`, await see(`return document.querySelector('dialog') === null`), true);
    console.log(`${at} まで: 合ったもの ${good}（あるはず ${EACH * (PHONES.findIndex(([w]) => w === width) + 1)}）、違ったもの ${bad}`);
  }
  console.log('例外', page.errors, '通信した先', [...page.sites]);
} finally { await page.close(); }
process.exitCode = good === EACH * PHONES.length && bad + page.errors.length + [...page.sites].filter((each) => each !== new URL(SITE).origin).length === 0 ? 0 : 1;
