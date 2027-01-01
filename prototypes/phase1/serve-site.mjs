// 公開する形のもの（/cash-gap-lens/ の下に置くビルド）を、手元で配る。GitHub Pages と同じく、無いファイルには 404 を返す（vite preview は index.html を返すので、足りないファイルに気づけない）
// 使い方: VITE_BASE_PATH=/cash-gap-lens/ npx vite build --outDir <フォルダー> --emptyOutDir して、 node prototypes/phase1/serve-site.mjs <フォルダー> [番号。省くと 4532]
// ふだんは、この機械からしか開けない。同じ Wi-Fi のスマートフォンで見るときだけ、初めに HOST=0.0.0.0 を付ける。見終わったら止める
import { readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
const [folder, port = '4532'] = process.argv.slice(2), BASE = '/cash-gap-lens/', HOST = process.env.HOST ?? '127.0.0.1';
if (folder === undefined) throw new Error('配るフォルダーを書いてください');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8' };
const read = (path) => { const file = join(folder, normalize(`/${path}`)); try { return statSync(file).isFile() ? { file, body: readFileSync(file) } : null; } catch { return null; } };
createServer(({ url }, response) => {
  const { pathname } = new URL(url, 'http://127.0.0.1'), found = pathname.startsWith(BASE) ? read(decodeURIComponent(pathname.slice(BASE.length)) || 'index.html') : null;
  if (found === null) { console.log(`404 ${pathname}`); response.writeHead(404, { 'content-type': 'text/plain' }).end('404'); return; }
  response.writeHead(200, { 'content-type': TYPES[extname(found.file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(found.body);
}).listen(Number(port), HOST, () => console.log(`http://${HOST}:${port}${BASE}`));
