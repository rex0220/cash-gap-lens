// @ts-check
// v1.0.0 の記録の控えを作る（docs/architecture.md 6.12、TST-06）。後の版の、開発が 1 か月の会社の記録が、v1.0.0 と同じかを見るのに使う。
//
// 使い方: タグ v1.0.0 のコードを、空の別のフォルダーに取り出してから、
//   git archive v1.0.0 | tar -x -C （フォルダー）
//   node scripts/write-records.mjs （フォルダー） tests/records-v1.0.0.txt
// 控えは 1 回だけ作り、書き直さない。あるファイルには書かない。
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { digestOf, written } from '../tests/records.ts';

const [, , folder, file] = process.argv;
if (folder === undefined || file === undefined) throw new Error('タグのコードのフォルダーと、書き出すファイルを書いてください');
const root = resolve(folder);
const { version } = JSON.parse(readFileSync(`${root}/package.json`, 'utf8'));
if (version !== '1.0.0') throw new Error(`v1.0.0 のコードではありません: ${version}`);

const server = await createServer({ root, configFile: false, appType: 'custom', logLevel: 'error', server: { middlewareMode: true, watch: null, hmr: false, ws: false } });
const [{ createRun, placesOf }, { ENDS }] = [await server.ssrLoadModule('/src/engine/index.ts'), await server.ssrLoadModule('/tests/helpers.ts')];

/** 範囲の端の組み合わせと、公開した共有 URL に出てくる条件（「前」も）。同じ条件は 1 回だけ @type {Map<string, object>} */
const companies = new Map();
for (const conditions of ENDS) companies.set(written(conditions), conditions);
for (const row of readFileSync(`${root}/tests/urls/v1.0.0.txt`, 'utf8').trimEnd().split('\n').slice(1)) {
  const { now, was } = JSON.parse(row.split('\t')[1] ?? '');
  for (const conditions of [now, was]) if (conditions !== null) companies.set(written(conditions), conditions);
}

const lines = [`# v${version} の記録: 条件、記録の件数、初めの不足・記録・場所の要約（SHA-256）`];
for (const [text, conditions] of companies) {
  const run = createRun(conditions);
  lines.push([text, run.records.length, digestOf([run.firstShortage, run.records, placesOf(run)])].join('\t'));
}
await server.close();
writeFileSync(file, `${lines.join('\n')}\n`, { flag: 'wx' });
console.log(`${file} に、${lines.length - 1} 行を書きました`);
