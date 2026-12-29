// 見本の動きを確かめる: 同じ条件を続けて変えたときの数え方（設計書 5.4）、Run の止まり方、伸びのスライダーを動かしたときの描き替えの時間
import { launch } from './chrome.mjs';
const page = await launch(); await page.size(1440, 900); await page.open(new URL('./layout.html', import.meta.url).href);
console.log(await page.run(`(async () => {
  const out = {}, g = (v) => { const i = document.querySelector('#s-growth input'); i.value = v; i.dispatchEvent(new Event('input')); }, now = () => [session.run.conditions.growth / M, session.before && session.before.conditions.growth / M, session.position], click = (id) => $(id).click();
  open('flat-1'); draw(); for (let i = 0; i < 3; i += 1) click('step');
  g(5); g(9); g(12); out['比べていない: 0 → 5 → 9 → 12'] = now(); g(0); out['元の 0 に戻す（位置 3 に戻るはず）'] = now(); g(7); click('step'); g(8); out['7 の後に Step、続けて 8（前は 7 のはず）'] = now();
  click('comparing'); g(20); g(30); out['比べて 20 → 30（前は 7 のまま）'] = now(); click('comparing'); g(31); out['切って 31（前は 30 のはず）'] = now();
  open('growing-1'); unit = 'month'; speed = 2; draw(); const t0 = performance.now(); click('run'); while (timer) await new Promise((ok) => setTimeout(ok, 20)); out['Run（1 か月ずつ、1 秒に 2 回）が止まった所と秒'] = [session.position, Math.round(performance.now() - t0) / 1000];
  const time = async (n, f) => { const all = []; for (let i = 0; i < n; i += 1) { const a = performance.now(); f(i); document.body.getBoundingClientRect(); all.push(performance.now() - a); await new Promise((ok) => requestAnimationFrame(ok)); } all.sort((a, b) => a - b); return [all[n >> 1], all[Math.floor(n * 0.95)]].map((x) => Math.round(x * 10) / 10); };
  for (const s of [6, 36]) { open('growing-1'); comparing = true; span = s; draw(); out['伸びを動かす 1 回（ミリ秒、中央値と 95%）範囲 ' + s] = await time(100, (i) => { cache.clear(); limits.clear(); g(i % 51); }); }
  open('growing-1'); span = 36; session = { ...session, reached: session.run.records.length - 1, position: session.run.records.length - 1 }; draw(); out['36 か月ぶん塗った後の Step Back 1 回'] = await time(100, () => { session = { ...session, position: session.position - 1 }; draw(); });
  return JSON.stringify(out, null, 1);
})()`), page.errors); await page.close();
