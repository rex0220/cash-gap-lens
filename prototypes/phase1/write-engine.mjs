// 製品の計算（src/engine と src/samples）を、見本のページが読める 1 つの engine.js にまとめる。エンジンを変えたら、動かし直す。
// 使い方: node prototypes/phase1/write-engine.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const code = "export * from '../../src/engine/index.ts'; export { EXPERIMENTS } from '../../src/samples/index.ts'; export { MONTH_ORDER } from '../../src/engine/run.ts';";
const bundle = await rolldown({ input: 'entry', plugins: [{ name: 'entry', resolveId: (id) => (id === 'entry' ? at('./entry.ts') : null), load: (id) => (id === at('./entry.ts') ? { code, moduleType: 'ts' } : null) }] });
const { output } = await bundle.generate({ format: 'iife', name: 'engine' });
writeFileSync(at('./engine.js'), `/* oxlint-disable */\n// write-engine.mjs が作ったもの。手で直さない\n${output[0].code}`);
console.log(`engine.js ${output[0].code.length} 文字`);
