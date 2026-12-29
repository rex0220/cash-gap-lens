// 「比べる」の決まり（CMP-03〜05、EXP-03、TST-04）を、エンジンの記録で確かめる。使い方: node prototypes/phase1/check-compare.mjs
import { compare as C, engine as E } from './load.mjs';
const M = 10_000, S = E.STANDARD, of = (id) => E.createRun(E.EXPERIMENTS.find((e) => e.id === id).conditions);
const say = (d) => (d === null ? '無い' : `${d.month} か月目 ${d.kind}（前 ${d.before / M}、後 ${d.after / M}）${d.inAfter ? '' : ' 後には無い取引'}`);
for (const [a, b] of [['growing-1', 'flat-1'], ['early-receipt-1', 'growing-1'], ['advance-1', 'growing-1'], ['late-payment-1', 'growing-1'], ['loan-1', 'growing-1']]) { const [x, y] = [of(a), of(b)]; console.log(a, '/', b, '| 利益:', say(C.divergenceOf(x, y, 'profit')), '| 現金:', say(C.divergenceOf(x, y, 'cash'))); }
// 範囲の端どうしと、1 つだけ違う組
const loans = [null, { amount: 300 * M, borrowMonth: 1, repayMonth: 36 }, { amount: 100 * M, borrowMonth: 3, repayMonth: 12 }, { amount: 80 * M, borrowMonth: 1, repayMonth: 2 }], runs = [];
for (const capital of [0, 200 * M, 1000 * M]) for (const growth of [0, 30 * M, 50 * M]) for (const costRate of [50, 80, 95]) for (const receiptLag of [0, 1, 2]) for (const paymentLag of [0, 1]) for (const advanceRate of [0, 30, 50]) for (const loan of loans) runs.push(E.createRun({ ...S, capital, growth, costRate, receiptLag, paymentLag, advanceRate, loan }));
let grows = 0; for (const run of runs) { const p = C.placesOf(run); if (p.every((v, i) => i === 0 || v > p[i - 1])) grows += 1; }
console.log(`場所が必ず増える: ${grows} / ${runs.length} 通り`);
const differ = (x, y) => Object.keys(S).filter((k) => JSON.stringify(x.conditions[k]) !== JSON.stringify(y.conditions[k])).length;
const t = { 組: 0, 分かれ目: 0, 入れ替えて違う: 0, 手前で違う: 0, '1 つだけ違う組': 0, '1 つだけで見えない': 0, '2 つ以上で見えない': 0, '2 つ以上で金額が違う': 0 };
let seed = 7; const pick = () => { seed = (seed * 48271) % 2147483647; return runs[seed % runs.length]; };
const near = (run) => { const c = run.conditions, k = ['capital', 'growth', 'costRate', 'receiptLag', 'paymentLag', 'advanceRate', 'loan'][seed % 7]; return E.createRun({ ...c, [k]: pick().conditions[k] }); };
for (let n = 0; n < 24_000; n += 1) {
  const x = pick(), y = n % 2 ? pick() : near(x), d = differ(x, y); if (d === 0) continue; t.組 += 1; if (d === 1) t['1 つだけ違う組'] += 1;
  for (const what of ['cash', 'profit']) {
    const a = C.divergenceOf(x, y, what), b = C.divergenceOf(y, x, what); if ((a?.place ?? null) !== (b?.place ?? null)) t.入れ替えて違う += 1; if (a === null) continue; t.分かれ目 += 1;
    const shown = (i) => C.OF[what](y.records[C.matchAt(x, i, y).position].state), mine = (i) => C.OF[what](x.records[i].state);
    if (a.position > 0 && shown(a.position - 1) !== mine(a.position - 1)) t.手前で違う += 1;
    if (shown(a.position) === mine(a.position)) t[d === 1 ? '1 つだけで見えない' : '2 つ以上で見えない'] += 1; else if (d > 1 && shown(a.position) !== a.before) t['2 つ以上で金額が違う'] += 1;
  }
}
console.log(JSON.stringify(t));
