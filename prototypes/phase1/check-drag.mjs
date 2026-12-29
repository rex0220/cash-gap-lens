// つまみを押さえたまま、状態を丸ごと入れ替えたとき（共有 URL を開くなど）に、古いつまみから入力が届くか（設計書 AD-21）。本物のマウスと指の入力で調べる。使い方: node prototypes/phase1/check-drag.mjs
import { launch } from './chrome.mjs';
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0}input{display:block;width:500px;margin:20px}</style><div id="box"></div><script>
let log, now; const make = () => { now = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: 50, value: 30 }); box.append(now); };
box.addEventListener('input', (e) => log.push(Number(e.target.value))); // React と同じく、上の要素で受ける
const start = () => { box.innerHTML = ''; make(); log = []; }, swap = { そのまま使う: () => { now.value = 30; log.push('入れ替え'); }, 作り直す: () => { now.remove(); make(); log.push('入れ替え'); } };</script>`;
const page = await launch({ fast: true }), x0 = 20 + 8 + (484 * 30) / 50; await page.size(800, 300); await page.open(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
const mouse = (type, d) => page.send('Input.dispatchMouseEvent', { type, x: x0 + d, y: 28, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }), touch = (type, d) => page.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x0 + d, y: 28 }] });
for (const [name, send, [down, move, up]] of [['マウス', mouse, ['mousePressed', 'mouseMoved', 'mouseReleased']], ['指', touch, ['touchStart', 'touchMove', 'touchEnd']]]) {
  if (name === '指') await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  for (const how of ['そのまま使う', '作り直す']) {
    await page.run('start()'); await send(down, 0); for (const d of [-20, -40]) await send(move, d); await page.run(`swap['${how}']()`); for (const d of [-60, -80, -100]) await send(move, d); await send(up, -100);
    const held = await page.run('log.slice(log.indexOf("入れ替え") + 1).length'); await page.run('log = []'); await send(down, -100); await send(move, -150); await send(up, -150);
    console.log(`${name}・${how}: 押さえたまま届いた入力 ${held}、押し直した後 ${await page.run('log.length')}`);
  }
}
await page.close();
