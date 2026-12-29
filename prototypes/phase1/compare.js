// 「比べる」の計算の試作（設計書 5.4）。見本のページと、check-*.mjs の両方で使う。製品では src/engine/compare.ts に書き直す
(() => {
  const E = globalThis.engine ?? globalThis.engineForCheck;
  /** 1 か月を 24 に分けた場所。取引 1 種類に 3 つずつ。不足と、足した元手は、支払いの 2 つ前と 1 つ前。順を比べるのにも、図の横の位置にも使う */
  const placeOf = (r) => (r.month === 0 ? 0 : (r.month - 1) * 24 + (E.MONTH_ORDER.indexOf(kindOf(r)) + 1) * 3 + (r.kind === 'shortage' ? -2 : r.kind === 'top-up' ? -1 : 0));
  const owners = new WeakMap();
  const kindOf = (r) => (r.kind === 'shortage' ? r.shortage.payment : r.kind === 'top-up' ? owners.get(r) : r.kind);
  const places = new WeakMap();
  /** 記録ごとの場所。どの Run でも、必ず増える */
  function placesOf(run) {
    if (!places.has(run)) { run.records.forEach((r, i) => { if (r.kind === 'top-up') owners.set(r, run.records[i - 1].shortage.payment); }); places.set(run, run.records.map(placeOf)); }
    return places.get(run);
  }
  /** 「前」の、いま示す記録。「後」の次の記録の手前まで（CMP-03）。初めの不足から先は出さない（CMP-05） */
  function matchAt(after, position, before) {
    const limit = placesOf(after)[position + 1] ?? Infinity, all = placesOf(before), end = before.firstShortage ?? all.length;
    let k = 0; while (k + 1 < end && all[k + 1] < limit) k += 1;
    return { position: k, stopped: before.firstShortage !== null && all[before.firstShortage] < limit };
  }
  const OF = { cash: (s) => s.balances.cash, profit: (s) => s.balances.sales - s.balances.costOfSales };
  /** 分かれ目（CMP-04）。どちらかの初めの不足の手前までで、値が初めて違った取引。position は、移る先の「後」の記録 */
  function divergenceOf(after, before, what) {
    const of = OF[what], A = placesOf(after), B = placesOf(before), stop = Math.min(...[after, before].map((r) => (r.firstShortage === null ? Infinity : placesOf(r)[r.firstShortage])));
    let i = -1, j = -1;
    for (;;) {
      const next = Math.min(A[i + 1] ?? Infinity, B[j + 1] ?? Infinity); if (next >= stop || next === Infinity) return null;
      if (A[i + 1] === next) i += 1; if (B[j + 1] === next) j += 1;
      const [x, y] = [of(after.records[i].state), of(before.records[j].state)];
      if (x !== y) { const r = A[i] === next ? after.records[i] : before.records[j]; return { place: next, month: r.month, kind: r.kind, after: x, before: y, position: i, who: A[i] !== next ? 'before' : B[j] !== next ? 'after' : 'both' }; }
    }
  }
  globalThis.compare = { placesOf, matchAt, divergenceOf, OF };
})();
