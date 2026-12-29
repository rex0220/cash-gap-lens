// 見本の画面を撮る。使い方: node shot.mjs 出力先 幅 高さ '開いた後に動かす JavaScript'
import { launch } from './chrome.mjs';
const [out, w = 1440, h = 900, js = ''] = process.argv.slice(2), page = await launch();
await page.size(Number(w), Number(h)); await page.open(new URL('./layout.html', import.meta.url).href); if (js) await page.run(`(() => { ${js}; draw(); })()`); await page.shot(out); if (page.errors.length) console.log(page.errors); await page.close();
