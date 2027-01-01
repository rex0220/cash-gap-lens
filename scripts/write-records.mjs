// @ts-check
// 公開した版の記録の控えを作る（docs/architecture.md 6.12・8.12、TST-06・08）。後の版の、足した条件を使わない会社の記録と解説が、その版と同じかを見るのに使う。
//
// 使い方: 控えを作る版のタグのコードを、空の別のフォルダーに取り出してから、
//   git archive v1.2.0 | tar -x -C （フォルダー）
//   node scripts/write-records.mjs （フォルダー） tests/records-v1.2.0.txt
// 作るのは、v1.0.0（開発が 1 か月の会社の記録）と、v1.2.0（開発が 2 か月以上の会社の記録と、解説の文）の 2 つ。
// 控えは 1 回だけ作り、書き直さない。あるファイルには書かない。
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { digestOf, toldAll, written, writtenLong, writtenPair } from '../tests/records.ts';

const [, , folder, file] = process.argv;
if (folder === undefined || file === undefined) throw new Error('タグのコードのフォルダーと、書き出すファイルを書いてください');
const root = resolve(folder);
const { version } = JSON.parse(readFileSync(`${root}/package.json`, 'utf8'));
if (version !== '1.0.0' && version !== '1.2.0') throw new Error(`控えを作る版（v1.0.0 か v1.2.0）のコードではありません: ${version}`);

const server = await createServer({ root, configFile: false, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, watch: null, hmr: false, ws: false } });
const load = (/** @type {string} */ path) => server.ssrLoadModule(path);
const [{ createRun, placesOf }, { ENDS, company, endsWith }] = [await load('/src/engine/index.ts'), await load('/tests/helpers.ts')];

/** 公開した共有 URL の、いまの会社と「前」と、比べているか @type {(list: string) => { now: any, was: any, isComparing: boolean }[]} */
const sharedIn = (list) => readFileSync(`${root}/tests/urls/${list}.txt`, 'utf8').trimEnd().split('\n').slice(1).map((row) => JSON.parse(row.split('\t')[1] ?? ''));
/** 記録の控えの 1 行 @type {(text: string, conditions: object) => string} */
const recordsLine = (text, conditions) => {
  const run = createRun(conditions);
  return [text, run.records.length, digestOf([run.firstShortage, run.records, placesOf(run)])].join('\t');
};

/** v1.0.0: 範囲の端の組み合わせと、公開した共有 URL に出てくる条件（「前」も）。同じ条件は 1 回だけ */
function first() {
  /** @type {Map<string, object>} */
  const companies = new Map();
  for (const conditions of [...ENDS, ...sharedIn('v1.0.0').flatMap(({ now, was }) => [now, was])]) if (conditions !== null) companies.set(written(conditions), conditions);
  return [`# v${version} の記録: 条件、記録の件数、初めの不足・記録・場所の要約（SHA-256）`, ...[...companies].map(([text, conditions]) => recordsLine(text, conditions))];
}

/**
 * v1.2.0: 開発が 2・6 か月の、範囲の端の組み合わせと、公開した共有 URL に出てくる、開発が 2 か月以上の会社の、記録。
 * 続けて、公開した共有 URL に出てくる組と、範囲の端から間引いた組の、すべての記録の解説
 */
async function second() {
  const [{ explain }, { TEXTS, tellStory }] = [await load('/src/explain/index.ts'), await load('/src/text/index.ts')];
  // v1.0.0 の一覧には、開発の月数が無い
  const shared = ['v1.0.0', 'v1.1.0'].flatMap(sharedIn).map(({ now, was, isComparing }) => ({ now: company(now), was: was && company(was), isComparing }));
  /** @type {Map<string, object>} */
  const companies = new Map();
  for (const conditions of [...[2, 6].flatMap(endsWith), ...shared.flatMap(({ now, was }) => [now, was])]) if (conditions !== null && conditions.developmentMonths > 1) companies.set(writtenLong(conditions), conditions);

  /** 比べていなければ、「前」は解説に出ない @type {Map<string, readonly [object, object | null]>} */
  const pairs = new Map();
  const add = (/** @type {any} */ now, /** @type {any} */ was) => pairs.set(writtenPair(now, was), [now, was]);
  for (const { now, was, isComparing } of shared) add(now, isComparing ? was : null);
  // 11 は、範囲の端の並び（入金 3 通り、借入 7 通り、ほかは 2 通り）のどれとも割り切れ合わないので、偏らない
  for (const months of [1, 2, 6]) for (const conditions of endsWith(months).filter((/** @type {object} */ _, /** @type {number} */ index) => index % 11 === months)) add(conditions, company());

  return [
    `# v${version} の記録と解説: 条件、記録の件数、初めの不足・記録・場所の要約（SHA-256）。now= で始まる行は、いまの会社と比べている「前」、記録の件数、すべての記録の日本語と英語の解説の要約`,
    ...[...companies].map(([text, conditions]) => recordsLine(text, conditions)),
    ...[...pairs].map(([text, [now, was]]) => {
      const [run, before] = [createRun(now), was && createRun(was)];
      return [text, run.records.length, digestOf(toldAll(run.records.length, (position, language) => tellStory(explain(run, position, before), TEXTS[language])))].join('\t');
    }),
  ];
}

const lines = version === '1.0.0' ? first() : await second();
await server.close();
writeFileSync(file, `${lines.join('\n')}\n`, { flag: 'wx' });
console.log(`${file} に、${lines.length - 1} 行を書きました`);
