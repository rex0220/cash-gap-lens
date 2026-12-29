// 画面なしの Chrome を 1 つ起動し、CDP で動かす小さな道具。npm の部品は使わない（macOS の Chrome の場所を決め打ち）
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
/** 描き替えの回数の制限を外し、GPU を使わない。描き替えを待つ並びの検査が、同じ画面のまま速くなる（Array Lens の設計書の付録 B.13）。時間を測る道具には使わない */
const FAST = ['--disable-frame-rate-limit', '--disable-gpu'];
export async function launch({ text = 16, fast = false, more = [] } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'cgl-chrome-'));
  // 利用者が、ブラウザーの設定で文字を大きくしたのと同じ。CSS で変えると、並びの切り替え（rem）に効かない
  if (text !== 16) { mkdirSync(join(dir, 'Default')); writeFileSync(join(dir, 'Default', 'Preferences'), JSON.stringify({ webkit: { webprefs: { default_font_size: text, default_fixed_font_size: text } } })); }
  const child = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', ...(process.env.BARS ? [] : ['--hide-scrollbars']), '--mute-audio', '--allow-file-access-from-files', ...(fast ? FAST : []), ...more, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  process.once('exit', () => { child.kill(); try { rmSync(dir, { recursive: true, force: true }); } catch { /* 消せなければ、OS の片付けに任せる */ } }); // 途中で落ちても、Chrome を残さない
  const ws = await new Promise((ok, no) => { let s = ''; child.stderr.on('data', (d) => { s += d; const m = s.match(/DevTools listening on (ws:\S+)/); if (m) { clearTimeout(late); ok(m[1]); } }); const late = setTimeout(() => no(new Error(s)), 15000); /* 片付けないと、早く終わっても、Node がこの時まで残る */ });
  const port = new URL(ws).port;
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page');
  const sock = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok) => (sock.onopen = ok));
  let id = 0; const wait = new Map(); const listeners = [];
  sock.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { const [ok, no] = wait.get(m.id); wait.delete(m.id); if (m.error) no(new Error(JSON.stringify(m.error))); else ok(m.result); } else listeners.forEach((f) => f(m)); };
  const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++id, [ok, no]); sock.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  if (process.env.TOUCH) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); // 指で使う機械（pointer: coarse）として開く
  // 読みに行った先のサイト。ほかのサイトと通信していないかを見る（GEN-03）
  await send('Network.enable'); const sites = new Set(); listeners.push((m) => { if (m.method === 'Network.requestWillBeSent' || m.method === 'Network.webSocketCreated') { const { protocol, origin } = new URL(m.params.request?.url ?? m.params.url); if (!['data:', 'blob:', 'about:'].includes(protocol)) sites.add(origin); } });
  const errors = []; listeners.push((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? 'error'); });
  return {
    send, errors, sites,
    size: (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }),
    async open(url) { const done = new Promise((ok) => { const f = (m) => { if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(f), 1); ok(); } }; listeners.push(f); }); await send('Page.navigate', { url }); await done; },
    async run(expression) { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; },
    async shot(file) { const { data } = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(file, Buffer.from(data, 'base64')); },
    async close() { const gone = new Promise((ok) => child.once('exit', ok)); sock.close(); child.kill(); await gone; child.stderr.destroy(); /* 残った補助プロセスが握っていると、Node が終われない */ rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); },
  };
}
