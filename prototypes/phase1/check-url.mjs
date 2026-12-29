// 共有 URL の案（設計書 5.12）を試す。でたらめな状態で、書いて読み戻すと同じになるかと、いちばん長いときの文字の数
import { engine as E } from './load.mjs';
const M = 10_000, KEYS = ['v', 'now', 'was', 'cmp', 'at', 'to', 'fig', 'tab', 'span', 'ahead', 'unit'];
const put = (c) => [c.capital / M, c.firstSales / M, c.growth / M, c.costRate, c.receiptLag, c.paymentLag, c.advanceRate, ...(c.loan ? [c.loan.amount / M, c.loan.borrowMonth, c.loan.repayMonth] : [])].join('.');
const write = ({ now, was, cmp, at, to, fig, tab, span, ahead, unit }) => `#v=1&now=${put(now)}${was ? `&was=${put(was)}` : ''}${cmp ? '&cmp=1' : ''}&at=${at}${to === at ? '' : `&to=${to}`}${fig === 'gap' ? '' : `&fig=${fig}`}${tab === 'tables' ? '' : `&tab=${tab}`}${span === 6 ? '' : `&span=${span}`}${ahead ? '' : '&ahead=0'}${unit === 'transaction' ? '' : `&unit=${unit}`}`;
const get = (s) => { const n = s.split('.').map(Number); return { capital: n[0] * M, firstSales: n[1] * M, growth: n[2] * M, costRate: n[3], receiptLag: n[4], paymentLag: n[5], advanceRate: n[6], loan: n.length === 10 ? { amount: n[7] * M, borrowMonth: n[8], repayMonth: n[9] } : null }; };
const read = (hash) => { const m = Object.fromEntries(hash.slice(1).split('&').map((x) => x.split('='))); if (Object.keys(m).some((k) => !KEYS.includes(k))) throw new Error(hash); return { now: get(m.now), was: m.was ? get(m.was) : null, cmp: m.cmp === '1', at: Number(m.at), to: Number(m.to ?? m.at), fig: m.fig ?? 'gap', tab: m.tab ?? 'tables', span: Number(m.span ?? 6), ahead: m.ahead !== '0', unit: m.unit ?? 'transaction' }; };
let seed = 20261229; const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return Math.floor((seed / 2 ** 32) * n); }, pick = (a) => a[rnd(a.length)];
const cond = () => { const borrowMonth = 1 + rnd(35); return { capital: rnd(1001) * M, firstSales: 100 * M, growth: rnd(51) * M, costRate: 50 + rnd(46), receiptLag: rnd(3), paymentLag: rnd(2), advanceRate: rnd(6) * 10, loan: rnd(2) ? { amount: (1 + rnd(300)) * M, borrowMonth, repayMonth: borrowMonth + 1 + rnd(36 - borrowMonth) } : null }; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b); let bad = 0, longest = '';
for (let i = 0; i < 20_000; i += 1) {
  const now = cond(), was = rnd(3) ? cond() : null, n = E.createRun(now).records.length, to = rnd(n), at = rnd(to + 1), v = { now, was, cmp: Boolean(was && rnd(2)), at, to, fig: pick(['gap', 'flow']), tab: pick(['tables', 'versus', 'history', 'limit']), span: pick([6, 12, 24, 36]), ahead: Boolean(rnd(2)), unit: pick(['transaction', 'month']) };
  if (!E.parseConditions(now).ok) throw new Error('範囲の外'); const h = write(v), r = read(h); if (!same(r, v) || write(r) !== h || !/^#[a-z0-9=&.]+$/.test(h)) bad += 1; if (h.length > longest.length) longest = h;
}
const big = { capital: 1000 * M, firstSales: 100 * M, growth: 50 * M, costRate: 95, receiptLag: 2, paymentLag: 1, advanceRate: 50, loan: { amount: 300 * M, borrowMonth: 35, repayMonth: 36 } }, worst = write({ now: big, was: big, cmp: true, at: 250, to: 251, fig: 'flow', tab: 'history', span: 36, ahead: false, unit: 'month' });
console.log(`20,000 通り、違ったもの ${bad}。いちばん長いもの ${longest.length} 文字、作れるいちばん長い形 ${worst.length} 文字\n${worst}`);
console.log(write({ now: E.STANDARD && { ...E.STANDARD, growth: 30 * M }, was: E.STANDARD, cmp: true, at: 10, to: 10, fig: 'gap', tab: 'tables', span: 6, ahead: true, unit: 'transaction' }));
