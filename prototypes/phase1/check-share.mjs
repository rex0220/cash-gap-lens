// 共有 URL を、本物の Chrome で開く・コピーする（設計書 5.12・5.14・5.15、付録 B.9）。画面の外のことだけを見る。残りは tests/ui/share.test.tsx。Array Lens の同じ名前の道具から写して直した
// 使い方: npm run build && npx vite preview --port 4531 --strictPort --host 127.0.0.1 を動かしておき、 node prototypes/phase1/check-share.mjs
// 機械のクリップボードには書かない。できたときは、書く文字を記録するだけのものに替え、断られるときは、Chrome の許可で断らせる
import { launch } from './chrome.mjs';
const url = process.env.URL_OF_PAGE ?? 'http://127.0.0.1:4531/';
/** 「伸びる会社」の不足へ、足した後に戻った所。借入のある、自分で決めた条件 */
const BUSY = 'v=1&now=200.100.30.80.2.0.0&was=200.100.0.80.2.0.0&cmp=1&at=10&to=14&tab=history&span=12&ahead=0&unit=month', LOAN = 'v=1&now=200.100.33.80.2.0.0.100.3.20&at=5';
/** 「開発が長い会社」の不足。版 2（SHR-04） */
const LONG = 'v=2&now=200.100.0.80.2.0.0.4&was=200.100.0.80.2.0.0.1&cmp=1&at=17&tab=versus&unit=month';
/** 「1 か月目の代金の遅れ」の不足と、借入もある、自分で決めた条件。版 3（SHR-05） */
const LATE = 'v=3&now=200.100.0.80.2.0.0.1.1.1&was=200.100.0.80.2.0.0.1&cmp=1&at=10&tab=versus&unit=month', BOTH = 'v=3&now=200.100.0.80.2.0.0.1.6.3.100.3.20&at=5';
const page = await launch(), WANT = 31; let bad = 0, count = 0;
const same = (name, got, wanted) => { count += 1; const [a, b] = [got, wanted].map((each) => JSON.stringify(each)); if (a !== b) { bad += 1; console.log(`✗ ${name}\n   ${a}\n   ${b}`); } else console.log(`✓ ${name}`); };
const run = (code) => page.run(`(async () => { const all = (q) => [...document.querySelectorAll(q)], named = (name) => all('button').find((b) => b.getAttribute('aria-label') === name || b.firstChild?.textContent === name), knob = (name) => document.querySelector('[data-knob=' + name + ']'), rest = (ms = 60) => new Promise((ok) => setTimeout(ok, ms)), chosen = (name) => document.querySelector('[role=group][aria-label="' + name + '"] [aria-pressed=true]').firstChild.textContent;
  const seen = () => ({ experiment: document.querySelector('select').selectedOptions[0].textContent, where: knob('history').getAttribute('aria-valuetext'), reached: knob('history').max, growth: knob('growth').getAttribute('aria-valuetext'), development: knob('developmentMonths').getAttribute('aria-valuetext'), delay: knob('delay-deal').value === 'none' ? null : knob('delay-deal').value + '・' + knob('delay-months').value, loan: knob('repayMonth')?.getAttribute('aria-valuetext') ?? null, tab: chosen('値の欄'), unit: chosen('1 回に進むのは'), hash: location.hash.slice(1), notice: document.querySelector('.notice')?.textContent ?? null });
  ${code} })()`);
const visit = async (hash = '') => { await page.open('about:blank'); await page.open(url + hash); }, reload = async () => { await run('location.reload()'); await new Promise((ok) => setTimeout(ok, 500)); };
const START = { experiment: '伸びる会社', where: '始まり', reached: '0', growth: '30 万円', development: '1 か月', delay: null, loan: null, tab: '3 つの表', unit: '1 件', hash: '', notice: null };
const OPENED = { experiment: '伸びる会社', where: '3 か月目・原価の支払いで不足', reached: '14', growth: '30 万円', development: '1 か月', delay: null, loan: null, tab: '履歴', unit: '1 か月', hash: BUSY, notice: null };
const LENT = { experiment: '自分で決めた条件', where: '2 か月目・納品', reached: '5', growth: '33 万円', development: '1 か月', delay: null, loan: '20 か月目', tab: '3 つの表', unit: '1 件', hash: LOAN, notice: null };
const PROJECT = { experiment: '開発が長い会社', where: '5 か月目・原価の支払いで不足', reached: '17', growth: '0 万円', development: '4 か月', delay: null, loan: null, tab: '比べる', unit: '1 か月', hash: LONG, notice: null };
const OVERDUE = { experiment: '1 か月目の代金の遅れ', where: '3 か月目・原価の支払いで不足', reached: '10', growth: '0 万円', development: '1 か月', delay: '1・1', loan: null, tab: '比べる', unit: '1 か月', hash: LATE, notice: null };
const MIXED = { experiment: '自分で決めた条件', where: '2 か月目・納品', reached: '5', growth: '0 万円', development: '1 か月', delay: '6・3', loan: '20 か月目', tab: '3 つの表', unit: '1 件', hash: BOTH, notice: null };
try {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true }); /* 窓にフォーカスが無いと、focus の出来事が出ない */ await page.size(1366, 768); await visit(); await run(`localStorage.setItem('cash-gap-lens-language', 'ja')`);
  await visit(`#${BUSY}`); same('URL で開く', await run('return seen()'), OPENED);
  await reload(); same('読み直しても、同じ状態', await run('return seen()'), OPENED);
  same('見え方と単位を替えても、`#` は残る', await run(`all('[role=group][aria-label="値の欄"] button')[3].click(); named('1 件').click(); await rest(); return [seen().tab, seen().unit, seen().hash]`), ['結末と上限', '1 件', BUSY]);
  same('進めると、`#` が消える。履歴の数は変わらない', await run(`const before = history.length; named('Step ▶').click(); await rest(); return [location.href, history.length - before]`), [url, 0]);
  await reload(); same('その後の読み直しは、「伸びる会社」の始まり', await run('return seen()'), START);
  same('動いている間に、`#` の後ろを替える', await run(`named('▶ Run').click(); await rest(1200); location.hash = '${LOAN}'; await rest(); const one = seen(); await rest(1500); return [one, seen(), named('▶ Run') !== undefined]`), [LENT, LENT, true]);
  same('ブラウザーの「戻る」で、`#` が無い所へ', await run('history.back(); await rest(200); return seen()'), START);
  same('ブラウザーの「進む」で、また開く', await run('history.forward(); await rest(200); return seen()'), LENT);
  same('続けて 2 回替えても、後のものになる', await run(`location.hash = '${BUSY}'; location.hash = 'v=9'; await rest(200); const state = seen(); return { ...state, notice: state.notice.includes('新しい版') }`), { ...OPENED, hash: 'v=9', notice: true });
  same('時計が進むたびに替えても、開いたものが消えない（30 回）', await run(`const lost = []; named('2').click(); for (let i = 0; i < 30; i += 1) { all('select')[0].value = 'flat-1'; all('select')[0].dispatchEvent(new Event('change', { bubbles: true })); await rest(0); named('▶ Run').click(); await rest(490 + (i % 15)); location.hash = '${LOAN}'; await rest(30); if (seen().hash !== '${LOAN}' || seen().where !== '2 か月目・納品') lost.push(i + ' ' + seen().hash + ' ' + seen().where); location.hash = ''; await rest(10); } named('1').click(); return lost`), []);
  same('読めない URL に替えると、動いたまま知らせる', await run(`location.hash = '${LOAN}'; await rest(); named('▶ Run').click(); await rest(300); location.hash = 'v=9'; await rest(); const { notice, growth, where } = seen(); await rest(1000); return [notice.includes('新しい版'), notice.includes('そのまま'), growth, named('⏸ Pause') !== undefined, seen().where !== where, seen().notice === notice]`), [true, true, '33 万円', true, true, true]);
  // 眺める
  same('「眺める」の間に替わると、終えてから開く。奥の画面が、また押せる', await run(`named('⏸ Pause').click(); await rest(); named('⛶ 眺める').click(); await rest(200); const isOpen = document.querySelector('dialog:modal') !== null; location.hash = '${BUSY}'; await rest(200); const b = named('Step ▶').getBoundingClientRect(), hit = document.elementFromPoint(b.x + 5, b.y + 5); return [isOpen, document.querySelector('dialog') === null, seen(), document.activeElement === named('⛶ 眺める'), hit === named('Step ▶')]`), [true, true, OPENED, true, true]);
  same('「眺める」の間に、読めない URL に替わっても、終えて知らせる', await run(`named('⛶ 眺める').click(); await rest(200); location.hash = 'v=8'; await rest(200); return [document.querySelector('dialog') === null, seen().where, seen().notice.includes('そのまま')]`), [true, OPENED.where, true]);
  same('知らせを閉じると、フォーカスが「URL をコピー」に移る', await run(`named('閉じる').click(); await rest(); return [seen().notice, document.activeElement === named('URL をコピー')]`), [null, true]);
  // 借入の月のつまみにフォーカスがあるまま
  same('借入の月にフォーカスがあるまま、借入の無い URL を開くと、「無し」へ移る', await run(`location.hash = '${LOAN}'; await rest(); knob('repayMonth').focus(); location.hash = '${BUSY}'; await rest(); return [document.activeElement.textContent, document.activeElement.closest('[role=group]').getAttribute('aria-label')]`), ['無し', '借入']);
  // 本物のマウスで、伸びをドラッグしている間に開く
  await visit(); const at = await run(`const b = knob('growth').getBoundingClientRect(); return [b.x, b.y + b.height / 2, b.width]`), mouse = (type, part) => page.send('Input.dispatchMouseEvent', { type, x: at[0] + at[2] * part, y: at[1], button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  await mouse('mousePressed', 0.6); await mouse('mouseMoved', 0.2); const dragged = await run('await rest(); return seen()');
  same('ドラッグで、伸びが動いている', [dragged.growth !== '30 万円', dragged.hash], [true, '']);
  await run(`location.hash = '${LOAN}'; await rest()`); await mouse('mouseMoved', 0.9); await mouse('mouseMoved', 0.1); await mouse('mouseReleased', 0.1);
  same('その間に開くと、残りのドラッグは効かない（AD-21）', await run('await rest(); return seen()'), LENT);
  await mouse('mousePressed', 0.3); await mouse('mouseMoved', 0.5); await mouse('mouseReleased', 0.5); same('押し直せば、また動く。`#` も消える', await run(`await rest(); const { growth, hash, where } = seen(); return [growth !== '33 万円', hash, where]`), [true, '', '始まり']);
  // 開発が長い会社（版 2）。版 1 と行き来しても、前の会社の開発の月数が残らない。コピーすると、同じ文字になる。開発を 1 か月に戻すと、版 1 で書く
  await visit(`#${LONG}`); same('版 2 の URL で開く', await run('return seen()'), PROJECT); await reload(); same('版 2 も、読み直して同じ状態', await run('return seen()'), PROJECT);
  same('版 2 → 版 1 → 版 2', await run(`location.hash = '${BUSY}'; await rest(); const one = seen(); location.hash = '${LONG}'; await rest(); return [one, seen()]`), [OPENED, PROJECT]);
  same('版 2 と版 1 の書き分け', await run(`const written = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => void written.push(text.split('#')[1]) } }); const copy = async () => { named('URL をコピー').click(); await rest(); }, choose = async (id) => { const s = all('select')[0]; s.value = id; s.dispatchEvent(new Event('change', { bubbles: true })); await rest(); }; await copy(); await choose('growing-1'); await copy(); await choose('long-1'); await copy(); return written`), [LONG, 'v=1&now=200.100.30.80.2.0.0&was=200.100.0.80.2.0.0&cmp=1&at=0&tab=versus&unit=month', 'v=2&now=200.100.0.80.2.0.0.4&was=200.100.0.80.2.0.0.1&cmp=1&at=0&tab=versus&unit=month']);
  // 代金が遅れる会社（版 3）。前の会社の遅れが残らない。月数の欄にフォーカスがあるまま、遅れの無い会社を開いても、フォーカスは同じ所に残る
  await visit(`#${LATE}`); same('版 3 の URL で開く', await run('return seen()'), OVERDUE); await reload(); same('版 3 も、読み直して同じ状態', await run('return seen()'), OVERDUE);
  same('版 3 → 版 1 → 版 3（借入も）→ 版 2', await run(`const all_ = []; for (const hash of ['${BUSY}', '${BOTH}', '${LONG}']) { location.hash = hash; await rest(); all_.push(seen()); } return all_`), [OPENED, MIXED, PROJECT]);
  same('月数の欄にフォーカスがあるまま、遅れの無い URL を開く', await run(`location.hash = '${LATE}'; await rest(); knob('delay-months').focus(); location.hash = '${BUSY}'; await rest(); return [document.activeElement === knob('delay-months'), knob('delay-months').tagName]`), [true, 'BUTTON']);
  same('版 3・2・1 の書き分け', await run(`const written = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => void written.push(text.split('#')[1]) } }); const copy = async () => { named('URL をコピー').click(); await rest(); }; for (const hash of ['${LATE}', '${BOTH}', '${LONG}', '${BUSY}']) { location.hash = hash; await rest(); await copy(); } return written`), [LATE, BOTH, LONG, BUSY]);
  // コピー
  await visit(`?from=note#${BUSY}`);
  same('コピーする文字と、「コピーしました」。ボタンの幅は変わらず、3 秒で戻る', await run(`const written = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => void written.push(text) } }); const b = named('URL をコピー'), width = b.getBoundingClientRect().width; b.click(); await rest(); const said = [document.querySelector('header [role=status]').textContent, b.getBoundingClientRect().width === width]; await rest(3200); return [written, ...said, document.querySelector('header [role=status]').textContent, location.href]`), [[`${url}#${BUSY}`], 'コピーしました', true, '', `${url}?from=note#${BUSY}`]);
  await visit(`#${LOAN}`); const { origin } = new URL(url); await page.send('Browser.setPermission', { origin, permission: { name: 'clipboard-write' }, setting: 'denied' });
  const denied = await run(`named('URL をコピー').click(); await rest(300); const field = document.querySelector('.notice input'); return field && [field.value, document.activeElement === field, getSelection().toString() === field.value, field.scrollLeft, document.querySelector('.notice p').textContent.length > 0]`);
  same('Chrome が断ると、URL の欄が出て、全部を選んである', denied, [`${url}#${LOAN}`, true, true, 0, true]);
  if (process.env.SHOT) { await page.shot(`${process.env.SHOT}/share-manual.png`); await visit('#v=9'); await page.shot(`${process.env.SHOT}/share-problem.png`); await page.size(360, 740); await visit('#v=9'); await run('await rest(200)'); await page.shot(`${process.env.SHOT}/share-narrow.png`); }
  same('例外は 0', page.errors, []); same('ほかのサイトと通信しない（GEN-03）', [...page.sites], [new URL(url).origin]);
  console.log(`${count} 件（あるはず ${WANT}）、違うもの ${bad}`);
} finally { await page.close(); }
process.exitCode = count === WANT && bad === 0 ? 0 : 1;
