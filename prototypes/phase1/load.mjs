// 見本の engine.js と compare.js を、Node.js で読む（check-*.mjs 用）
import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';
for (const file of ['engine.js', 'compare.js']) runInThisContext(readFileSync(new URL(file, import.meta.url), 'utf8').replace(/^var engine/m, 'globalThis.engine'), file);
export const { engine, compare } = globalThis;
