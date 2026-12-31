// @ts-check
// 共有 URL と、開いたときの読み出しの一覧を作る（docs/architecture.md 5.15 の「共有 URL の一覧」、TST-05）。
//
// 使い方: node scripts/write-urls.mjs tests/urls/v1.1.0.txt（ファイルの名前の版で、書く会社が決まる）
// 公開した版の一覧は書き直さない（SHR-01）。後の版で足した分は、その版のファイルに書く（設計書 6.12）。あるファイルには書かないので、タグを付ける前に作り直すときは、先に消す。
import { writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createServer } from 'vite';

/** @typedef {readonly (readonly [now: string, was: string | null])[]} Companies */
/** 条件を、共有 URL と同じ順と単位（万円・%・月）で書く: 初めの元手、初めの月の売上、伸び、原価、入金、支払い、前金、（借入の額、借りる月、返す月） */
const [FLAT, GROWING] = ['200.100.0.80.2.0.0', '200.100.30.80.2.0.0'];
/** いまの条件と、「前」の条件。7 つの実験、範囲の端、同じ月に 2 回不足する条件、半端な値が、どれも入るようにする */
/** @type {Companies} */
const FIRST = [
  // 7 つの実験のまま
  [FLAT, null],
  [GROWING, FLAT],
  ['200.100.20.80.2.0.0', null],
  ['200.100.30.80.1.0.0', GROWING],
  ['200.100.30.80.2.0.30', GROWING],
  ['200.100.30.80.2.1.0', GROWING],
  ['200.100.30.80.2.0.0.100.3.12', GROWING],
  // 同じ月に、原価の支払いと返済の両方で不足する（AD-22）
  ['0.100.0.95.2.0.0.1.1.2', FLAT],
  ['0.100.50.95.2.0.0.300.35.36', '0.100.50.95.2.0.0'],
  // 範囲の端
  ['0.100.50.95.2.0.0', '1000.100.0.50.0.1.50'],
  ['1000.100.0.50.0.1.50', '0.100.50.95.2.0.0'],
  ['1000.100.50.50.0.0.50.300.1.36', GROWING],
  ['0.100.0.50.1.1.0.1.35.36', '0.100.0.50.1.1.0'],
  ['0.100.50.50.0.0.0.300.1.2', null],
  // 半端な値。「前」との違いが、いくつもある
  ['73.100.17.83.1.0.10.41.7.19', '199.100.31.79.2.1.40.7.2.23'],
  ['318.100.43.91.2.1.20.137.11.12', GROWING],
  ['1.100.1.51.1.1.40', '1.100.1.51.1.1.40'],
  ['101.100.29.94.2.0.50.299.4.31', null],
  ['587.100.37.67.0.1.10', '586.100.37.67.0.1.10'],
  ['200.100.33.80.2.0.0.100.3.20', '200.100.33.80.2.0.0'],
];

/** 版 2 の、開発が長い会社。前金の次に、開発の月数が入る。どちらかは 2 か月以上（SHR-04） */
const [LEVEL, LONG] = ['200.100.0.80.2.0.0.1', '200.100.0.80.2.0.0.4'];
/** 足した 2 つの実験、開発 2〜6 か月、「前」だけが長い組、初めの納品より前の不足、範囲の端、割り切れない原価、半端な値 @type {Companies} */
const SECOND = [
  // 足した 2 つの実験のまま
  [LONG, LEVEL],
  ['200.100.0.80.2.0.30.4', LONG],
  // 「前」だけが長い。いまの会社は、受けた月に納品する
  [LEVEL, LONG],
  ['200.100.30.80.2.0.0.1.100.3.12', '200.100.30.80.2.0.0.2'],
  // 開発 2〜6 か月。80 万円を 3 か月で割ると、100 円に満たない分が出る（BIZ-09）
  ['200.100.30.80.2.0.0.2', '200.100.30.80.2.0.0.1'],
  ['300.100.0.80.1.1.0.3', '300.100.0.80.1.1.0.5'],
  ['587.100.7.67.0.1.10.5', '586.100.7.67.0.1.10.5'],
  ['1000.100.0.50.0.0.0.6', null],
  // 初めの納品より前に足りなくなる
  ['0.100.0.95.2.0.0.6', LEVEL],
  ['130.100.0.80.2.0.0.6', '200.100.0.80.2.0.0.1'],
  // 同じ月に、原価の支払いと返済の両方で不足する（AD-22）
  ['0.100.0.95.2.0.0.3.1.1.2', '0.100.0.95.2.0.0.3'],
  ['0.100.50.95.2.0.0.4.100.35.36', '0.100.50.95.2.0.0.4'],
  // 範囲の端
  ['0.100.50.95.2.0.0.6', '1000.100.0.50.0.1.50.2'],
  ['1000.100.50.95.2.1.50.6.300.1.36', '0.100.0.50.0.0.0.2'],
  ['1000.100.0.50.0.1.50.2.1.35.36', '0.100.50.95.2.0.0.6.300.1.2'],
  // 半端な値。「前」との違いが、いくつもある
  ['73.100.17.83.1.0.10.5.41.7.19', '199.100.31.79.2.1.40.2.7.2.23'],
  ['318.100.43.91.2.1.20.3.137.11.12', LONG],
  ['1.100.1.51.1.1.40.4', '1.100.1.51.1.1.40.4'],
];

/** 版ごとの、共有 URL の版と会社 */
const LISTS = /** @type {const} */ ({ 'v1.0.0.txt': { version: 1, companies: FIRST }, 'v1.1.0.txt': { version: 2, companies: SECOND } });
const [, , file = ''] = process.argv;
const list = LISTS[/** @type {keyof typeof LISTS} */ (basename(file))];
if (list === undefined) throw new Error(`書き出すファイルの名前は、${Object.keys(LISTS).join('・')} のどれか`);
const { version, companies } = list;

// 画面と同じコードを、Vite に読ませる
const server = await createServer({ configFile: false, appType: 'custom', logLevel: 'error', server: { middlewareMode: true, watch: null, hmr: false, ws: false } });
const load = (/** @type {string} */ name) => server.ssrLoadModule(`/${name}.ts`);
const [{ encodeShare, decodeShare }, { FIGURES, SPANS, TABS }, { asFirst, readingsOf }] = [await load('src/share/url'), await load('src/share/view'), await load('tests/readings')];
/** @param {string} text */
/** 読み出し。v1.0.0 の一覧は、そのころの形で書いてある */
const readings = (/** @type {string} */ text) => (version === 1 ? asFirst(readingsOf(read(text))) : readingsOf(read(text)));
const read = (text) => {
  const result = decodeShare(text);
  if (!result.ok) throw new Error(`${result.problem}: ${text}`);
  return result.shared;
};

/** 見え方と単位の、すべての組 @type {{ view: object; unit: string }[]} */
const LOOKS = FIGURES.flatMap((/** @type {string} */ figure) =>
  TABS.flatMap((/** @type {string} */ tab) => SPANS.flatMap((/** @type {number} */ span) => [true, false].flatMap((isAhead) => ['transaction', 'month'].map((unit) => ({ view: { figure, tab, span, isAhead }, unit }))))),
);

const lines = [`# ${process.arch}（Node.js ${process.version}、${process.platform}）`];
for (const [now, was] of companies) {
  // 「前」だけが長い組は、1 社だけでは版 2 にならないので、「前」も付けて読む
  const { run } = read(`v=${version}&now=${now}${was === null ? '' : `&was=${was}`}&at=0`).session;
  /** @type {readonly { kind: string; month: number; position: number }[]} */
  const records = run.records;
  const end = records.length - 1;
  const every = (/** @type {string} */ kind) => records.filter((record) => record.kind === kind).map(({ position }) => position);
  const [shortages, topUps, borrows, repays] = [every('shortage'), every('top-up'), every('borrow'), every('repay')];
  /** 同じ月の、2 つ目の足した元手 */
  const second = topUps.filter((position, i) => i > 0 && records[position]?.month === records[topUps[i - 1] ?? 0]?.month);
  /** いまの番号と、着いたことのある、いちばん先の番号 @type {(readonly [number, number])[]} */
  const places = [
    [0, 0],
    [Math.round(end * 0.21), Math.round(end * 0.21)],
    [Math.round(end * 0.4), Math.round(end * 0.73)],
    [Math.round(end * 0.62), Math.round(end * 0.62)],
    [Math.round(end * 0.87), end],
    [end, end],
    ...shortages.slice(0, 1).flatMap((position) => /** @type {const} */ ([[position, position], [position, end], [position + 1, position + 1]])),
    ...shortages.slice(-1).map((position) => /** @type {const} */ ([position, position])),
    ...second.slice(0, 1).flatMap((position) => /** @type {const} */ ([[topUps[topUps.indexOf(position) - 1] ?? 0, position], [position, position]])),
    // 借入と、その前の、同じ月の入金。月の中の順が替わると、2 つの番号が入れ替わる
    ...borrows.flatMap((position) => [position - 1, position]).filter((position) => records[position]?.kind !== 'deliver').map((position) => /** @type {const} */ ([position, position])),
    ...repays.slice(0, 1).map((position) => /** @type {const} */ ([position, end])),
    // 版 2 だけ: 開発を進めた所（初めと、作りかけが重なった後）、初めの納品の前と後、同じ月の 2 つ目の不足へ戻った所、36 か月より後に納品する注文を受けた所
    ...(version === 1 ? [] : /** @type {const} */ ([every('work').slice(0, 1), every('work').slice(8, 9), every('deliver').slice(0, 1).flatMap((position) => [position - 1, position]), every('order').slice(-1)]).flat().map((position) => /** @type {const} */ ([position, position]))),
    ...(version === 1 ? [] : second.slice(0, 1).map((position) => /** @type {const} */ ([position - 1, position]))),
  ];
  for (const [position, reached] of new Map(places.map((place) => [place.join(), place])).values()) {
    const at = lines.length - 1;
    // 「前」があれば、3 回に 1 回は、比べていない状態にする。組は、近い行で大きく変わるように、とびとびに選ぶ
    const { view, unit } = LOOKS[(at * 37) % LOOKS.length] ?? {};
    const shared = read(`v=${version}&now=${now}${was === null ? '' : `&was=${was}${at % 3 === 2 ? '' : '&cmp=1'}`}&at=${position}${reached === position ? '' : `&to=${reached}`}`);
    const text = encodeShare({ ...shared, view, unit });
    lines.push(`${text}\t${JSON.stringify(readings(text))}`);
  }
}
await server.close();
writeFileSync(file, `${lines.join('\n')}\n`, { flag: 'wx' });
console.log(`${file} に、${lines.length - 1} 行を書きました（${process.arch}）`);
