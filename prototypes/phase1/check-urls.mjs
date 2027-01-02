// 共有 URL の一覧（tests/urls/）を、本物の Chrome で、すべて開く（SHR-01・TST-05、設計書 5.15、付録 B.11）。Array Lens の同じ名前の道具から写して直した
// 結末を伏せていない（字まで、別に書いた計算と比べる）、知らせが出ない、アドレスが書き換わらない、止まっている。実験、条件のつまみ、いる所の名前、着いたことのある所、時計、式の額（作りかけは、どちらかの開発が 2 か月以上のときだけ）と「前」の額、図、範囲、「先も見せる」、値の欄、単位が、製品を通さずに求めたとおり。`Reset` で、始まりに戻る
// 使い方: 公開する形で配り（serve-site.mjs）、 node prototypes/phase1/check-urls.mjs [版]。版（v1.1.0 など）を書くと、その一覧だけを開くので、並べて動かせる。公開した後は、SITE に公開した場所を書く
import { readdirSync, readFileSync } from 'node:fs';
import { naive } from '../../tests/naive.ts';
import { launch } from './chrome.mjs';
const SITE = process.env.SITE ?? 'http://127.0.0.1:4532/cash-gap-lens/', place = new URL('../../tests/urls/', import.meta.url);
const EXPERIMENTS = { '200.100.0.80.2.0.0': '横ばいの会社', '200.100.30.80.2.0.0': '伸びる会社', '200.100.20.80.2.0.0': '伸びの上限', '200.100.30.80.1.0.0': '入金を早める', '200.100.30.80.2.0.30': '前金をもらう', '200.100.30.80.2.1.0': '支払いを遅らせる', '200.100.30.80.2.0.0.100.3.12': '借りてつなぐ', '200.100.0.80.2.0.0.4': '開発が長い会社', '200.100.0.80.2.0.30.4': '長い開発で前金をもらう', '200.100.0.80.2.0.0.1.1.1': '1 か月目の代金の遅れ', '200.100.0.80.2.0.0.1.6.1': '6 か月目の代金の遅れ' };
const KINDS = { order: '受注', advance: '前金の入金', work: '開発を進める', deliver: '納品', 'receive-late': '遅れた入金', receive: '入金', late: '入金の遅れ', borrow: '借入', 'pay-cost': '原価の支払い', repay: '借入の返済' }, PAYMENTS = { 'pay-cost': '原価の支払い', repay: '返済' }, SPANS = [6, 12, 24, 36];
const man = (yen) => `${yen < 0 ? '−' : ''}${(Math.abs(yen) / 10_000).toLocaleString('en-US', { maximumFractionDigits: 4 })}`;
const nameOf = ({ month, kind, payment }) => (month === 0 ? '始まり' : `${month} か月目・${kind === 'shortage' ? `${PAYMENTS[payment]}で不足` : kind === 'top-up' ? `足した元手（${PAYMENTS[payment]}）` : KINDS[kind]}`);
const termsOf = ({ cash, capital, sales, costOfSales, receivable, workInProgress, payable, advances, loan }, isLong) => [cash, capital, sales - costOfSales, receivable, ...(isLong ? [workInProgress] : []), payable, advances, loan].map(man);
/** 結末の文（UI-09・19）。エンジンを通さずに、別に書いた計算から作る */
function endingOf([capital, firstSales, , costRate, receiptLag, paymentLag, advanceRate], { growth, months, delay: [deal, late], loan: [amount, borrowMonth, repayMonth] }) {
  const { shortages: [first], monthEndCash } = naive({ capital: capital * 10_000, firstSales: firstSales * 10_000, growth: growth * 10_000, costRate, receiptLag, paymentLag, advanceRate, developmentMonths: months, delay: deal === undefined ? null : { deal, months: late }, loan: amount === undefined ? null : { amount: amount * 10_000, borrowMonth, repayMonth } });
  if (first !== undefined) return `${first.month} か月目の${KINDS[first.payment]}で ${man(first.short)} 足りない`;
  const lowest = Math.min(...monthEndCash);
  return `36 か月、足りる。月末の現金の最少は ${man(lowest)}（${monthEndCash.flatMap((cash, i) => (cash === lowest ? [i + 1] : [])).join('・')} か月目）`;
}
/** 条件の数。版 1 には、開発の月数が無い（SHR-04）。版 3 では、その次に、遅れの 2 つの数が入ることがある。借入は 3 つなので、残りの数で分かる（SHR-05） */
const companyOf = (version, written) => { const [capital, , growth, costRate, receipt, payment, advance, ...more] = written.split('.').map(Number), months = version === '1' ? 1 : more.shift(), delay = version === '3' && more.length % 3 === 2 ? more.splice(0, 2) : []; return { capital, growth, costRate, receipt, payment, advance, months, delay, loan: more }; };
/** 開発が 1 か月で、遅れの無い条件は、版 2・3 で書いてあっても、版 1 の実験と同じ */
const experimentOf = (version, written) => { const numbers = written.split('.'); if (version !== '1' && numbers[7] === '1' && companyOf(version, written).delay.length === 0) numbers.splice(7, 1); return EXPERIMENTS[numbers.join('.')] ?? '自分で決めた条件'; };
/** 条件と見え方は URL の文字から、いる所と金額は一覧の読み出しから、画面に出るはずのものを求める */
function wantedOf(text, { at, to, before }) {
  const v = Object.fromEntries(text.split('&').map((each) => each.split('='))), { capital, growth, costRate, receipt, payment, advance, months, delay, loan } = companyOf(v.v, v.now), span = Number(v.span ?? 6), isLong = months > 1 || (v.cmp === '1' && companyOf(v.v, v.was).months > 1), old = v.cmp === '1' ? termsOf(before.balances, isLong) : null;
  return {
    experiment: experimentOf(v.v, v.now), knobs: [`${growth} 万円`, `${capital.toLocaleString('en-US')} 万円`, `${costRate}%`, `${advance}%`, `${months} か月`, ...(loan.length > 0 ? [`${loan[0]} 万円`, `${loan[1]} か月目`, `${loan[2]} か月目`] : [])],
    receipt: ['当月末', '翌月末', '翌々月末'][receipt], payment: ['当月末', '翌月末'][payment], loan: loan.length > 0 ? 'あり' : '無し', delay: delay.length > 0 ? [`${delay[0]} か月目`, `${delay[1]} か月`] : ['無し', '—'],
    where: nameOf(at), position: [v.at, v.to ?? v.at], reached: nameOf(to), clock: `${at.topUps > 0 ? `仮の続き（${man(at.topUps)} を足した）` : ''}${at.month === 0 ? 0 : at.month} / 36 か月目`,
    terms: termsOf(at.balances, isLong), before: old && old.map((each, i) => (i === 1 && at.topUps > 0 ? null : `前 ${each}`)), isComparing: v.cmp === '1',
    ending: [endingOf(v.now.split('.').map(Number), companyOf(v.v, v.now)), 0], // 伏せた文や、「結末を見る」が無い
    figure: { gap: 'すき間の図', flow: '取引の流れ' }[v.fig ?? 'gap'], tab: { tables: '3 つの表', versus: '比べる', history: '履歴', limit: '結末と上限' }[v.tab ?? 'tables'], unit: { transaction: '1 件', month: '1 か月' }[v.unit ?? 'transaction'],
    span: String(SPANS.find((each) => each >= span && each >= at.month)), isAhead: v.ahead !== '0', hash: `#${text}`, notice: null, isStopped: true, isBroken: false,
  };
}
const page = await launch(); let bad = 0;
try {
  await page.size(1366, 768); await page.open(SITE); await page.run(`localStorage.setItem('cash-gap-lens-language', 'ja')`);
  const only = process.argv[2], files = readdirSync(place).filter((file) => only === undefined || file === `${only}.txt`); if (files.length === 0) throw new Error(`一覧が無い: ${only}`);
  for (const file of files) {
    const lines = readFileSync(new URL(file, place), 'utf8').trimEnd().split('\n').slice(1).map((line) => line.split('\t')), texts = lines.map(([text]) => text);
    await page.open('about:blank'); await page.open(`${SITE}#${texts[0]}`); // 初めの 1 件は、読み込んで開く。残りは、開いたまま `#` の後ろを替える
    const seen = await page.run(`(async () => {
      const all = (q) => [...document.querySelectorAll(q)], named = (name, from = '') => all(from + ' button').find((b) => b.firstChild?.textContent === name), knob = (k) => document.querySelector('[data-knob=' + k + ']'), rest = (ms = 30) => new Promise((ok) => setTimeout(ok, ms)), out = [];
      const on = (label) => all('[role=group][aria-label="' + label + '"] button').filter((b) => b.ariaPressed === 'true').map((b) => b.firstChild.textContent).join(), press = async (b) => { b.click(); await rest(); };
      for (const text of ${JSON.stringify(texts)}) {
        if (location.hash !== '#' + text) location.hash = text;
        await rest();
        const see = { ending: [document.querySelector('[data-part=outcome] b')?.textContent.replaceAll('\\u00a0', ' ') ?? null, all('.is-veiled').length + all('button').filter((b) => b.textContent === '結末を見る').length], experiment: document.querySelector('select').selectedOptions[0].textContent, knobs: ['growth', 'capital', 'costRate', 'advanceRate', 'developmentMonths', 'amount', 'borrowMonth', 'repayMonth'].flatMap((k) => knob(k)?.getAttribute('aria-valuetext') ?? []), receipt: on('入金'), payment: on('支払い'), loan: on('借入'), delay: ['deal', 'months'].map((k) => knob('delay-' + k)).map((e) => e.tagName === 'SELECT' ? e.selectedOptions[0].textContent : e.firstChild.textContent),
          where: knob('history').getAttribute('aria-valuetext'), position: [knob('history').value, knob('history').max], clock: document.querySelector('[data-part=clock]').textContent.replaceAll('\\u00a0', ' '),
          terms: all('.equation .term').map((e) => e.querySelector('dd').lastChild.textContent), isComparing: named('比べる', '.figure').ariaPressed === 'true', figure: on('大きく見る図'), tab: on('値の欄'), unit: on('1 回に進むのは'), hash: location.hash, notice: document.querySelector('.notice')?.textContent ?? null, isStopped: named('▶ Run') !== undefined, isBroken: /NaN|undefined|Infinity/.test(document.body.innerText) };
        const old = all('.equation .term').map((e) => e.querySelector('[data-part=before]')?.textContent ?? null); see.before = old.some((each) => each !== null) ? old : null;
        // 範囲と「先も見せる」は、すき間の図の上にだけ出る
        await press(named('すき間の図')); see.span = on('範囲（か月）') || all('.figure [role=group]').map((g) => [...g.querySelectorAll('button')].filter((b) => b.ariaPressed === 'true').map((b) => b.textContent).join()).find((each) => /^(6|12|24|36)$/.test(each)) || null; see.isAhead = named('先も見せる').ariaPressed === 'true';
        const slider = knob('history'); if (slider.value !== slider.max) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(slider, slider.max); slider.dispatchEvent(new Event('input', { bubbles: true })); await rest(); } see.reached = knob('history').getAttribute('aria-valuetext');
        const reset = named('Reset'); see.start = [reset.disabled]; await press(reset); see.start.push(knob('history').getAttribute('aria-valuetext'), knob('history').max, location.hash, knob('growth').getAttribute('aria-valuetext')); out.push(see);
      }
      return out; })()`);
    let wrong = 0;
    for (const [i, now] of seen.entries()) {
      const readings = JSON.parse(lines[i][1]), want = wantedOf(texts[i], readings), { start, ...rest } = now;
      // 初めから始まりにいて、先へ着いたことも無ければ、`Reset` では何も変わらないので、`#` も残る
      const begin = ['始まり', '0', want.position[1] === '0' ? want.hash : '', want.knobs[0]];
      const gaps = [...new Set([...Object.keys(want), ...Object.keys(rest)])].filter((key) => JSON.stringify(rest[key]) !== JSON.stringify(want[key])).map((key) => `${key}: ${JSON.stringify(rest[key])}（あるはず: ${JSON.stringify(want[key])}）`);
      if (JSON.stringify(start.slice(1)) !== JSON.stringify(begin)) gaps.push(`Reset の後: ${start.slice(1)}（あるはず: ${begin}）`);
      if (gaps.length > 0) { wrong += 1; if (wrong <= 5) console.log(`✗ ${texts[i]}\n   ${gaps.join('\n   ')}`); }
    }
    if (seen.length !== texts.length || texts.length === 0) { wrong += 1; console.log(`開いた数が違う: ${seen.length} / ${texts.length}`); }
    bad += wrong; console.log(`${file}: ${texts.length} 件、違ったもの ${wrong}`);
  }
  const away = [...page.sites].filter((each) => each !== new URL(SITE).origin); bad += away.length; // GEN-03
  console.log(`${SITE}: 画面の間違い`, page.errors, 'ほかのサイトとの通信', away);
} finally { await page.close(); }
process.exitCode = bad + page.errors.length === 0 ? 0 : 1;
