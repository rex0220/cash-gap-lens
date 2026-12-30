// 拡張子の無い読み込みと TSX を、Node.js だけで読むための決まり。レビューで、製品のコードを動かすときに使う（docs/codex-review-prompt.md）。
// 使い方: node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '…'
import { existsSync, readFileSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'rolldown/utils';
const isFile = (url) => existsSync(url) && statSync(url).isFile();
registerHooks({
  resolve(name, context, next) {
    const found = name.startsWith('.') && !context.parentURL.includes('/node_modules/') ? ['', '.ts', '.tsx', '/index.ts'].map((end) => new URL(name + end, context.parentURL)).find(isFile) : undefined;
    return next(found?.href ?? name, context);
  },
  load(url, context, next) {
    if (!url.endsWith('.tsx')) return next(url, context);
    const { code, errors } = transformSync(fileURLToPath(url), readFileSync(new URL(url), 'utf8'), { jsx: { runtime: 'automatic' } });
    if (errors.length > 0) throw new Error(errors[0].message);
    return { format: 'module', source: code, shortCircuit: true };
  },
});
