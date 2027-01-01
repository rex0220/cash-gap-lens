import { execFile, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync, inflateSync } from 'node:zlib';
import { afterAll, describe, expect, it } from 'vitest';
import { createRun } from '../src/engine';
import { EXPERIMENTS } from '../src/samples';
import { man, TEXTS } from '../src/text';

// 公開のしくみ（REL-01・REL-03・REL-04・TST-05、docs/architecture.md 5.16・7.8）。Array Lens のテストを写して直した

const root = fileURLToPath(new URL('..', import.meta.url));

describe('公開のワークフロー（REL-01・TST-05）', () => {
  const text = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');
  const jobs = text.slice(text.indexOf('\njobs:'));
  const [toTest, toDeploy] = [jobs.indexOf('\n  test:'), jobs.indexOf('\n  deploy:')];
  const [check, test, deploy] = [jobs.slice(0, toTest), jobs.slice(toTest, toDeploy), jobs.slice(toDeploy)];
  const runsOf = (job: string) => [...job.matchAll(/^ {8}run: (.+)$/gm)].map(([, command]) => command);
  /** リポジトリが非公開の間は、公開しない */
  const ON_MAIN = "if: github.event_name == 'push' && github.ref == 'refs/heads/main' && !github.event.repository.private";
  const ARCH = 'test "$(node -p process.arch)" = x64';

  it('仕事は 3 つ。どれも x64 の、版まで書いた機械で走らせる', () => {
    expect([...jobs.matchAll(/^ {2}(\w+):$/gm)].map(([, name]) => name)).toEqual(['check', 'test', 'deploy']);
    for (const job of [check, test, deploy]) expect([...job.matchAll(/^ {4}runs-on: (.+)$/gm)].map(([, name]) => name)).toEqual(['ubuntu-24.04']);
    expect(text).not.toMatch(/\b(?:in|ex)clude:|matrix\.(?!part\b)/);
  });

  it('テストは、分けた数だけの番号を、すべて動かす。1 つでも欠けたら落ち、どれかが失敗しても、ほかは終わりまで見る', () => {
    expect(test).toMatch(/^ {6}fail-fast: false$/m);
    const parts = /^ {8}part: \[(.+)\]$/m.exec(test)![1]!.split(', ').map(Number);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts).toEqual(parts.map((_, i) => i + 1));
    expect(runsOf(test)).toEqual([ARCH, 'npm ci', `npm run test -- --shard=\${{ matrix.part }}/${parts.length}`]);
    expect(test).toContain(`name: Test (\${{ matrix.part }}/${parts.length})`);
    expect(test).not.toMatch(/\bif: /); // 条件を付けて飛ばさない
  });

  it('CPU・型検査・lint・ビルド・dist の確かめを、この順に行う。失敗を見逃す書き方は無い', () => {
    expect(runsOf(check)).toEqual([ARCH, 'npm ci', 'npm run typecheck', 'npm run lint', 'npm run build', 'node scripts/check-dist.mjs dist --base /cash-gap-lens/']);
    expect(check).toContain('VITE_BASE_PATH: /cash-gap-lens/');
    expect(text).not.toMatch(/continue-on-error|always\(\)|failure\(\)|\|\| true/);
    // 確かめる手順に、条件を付けて飛ばさない。条件があるのは、公開するものを渡す手順だけ
    expect(check.match(/\bif: .+/g)).toEqual([ON_MAIN]);
    expect(check.indexOf(ON_MAIN)).toBeGreaterThan(check.indexOf('check-dist.mjs'));
  });

  it('公開は、すべての確かめが通った後、main への push のときだけ', () => {
    expect(deploy).toMatch(/^ {4}needs: \[check, test\]$/m);
    // 置くのは、いちばん新しい main だと確かめてから
    expect(deploy.match(/\bif: .+/g)).toEqual([ON_MAIN, "if: steps.latest.outputs.publish == 'true'"]);
    expect(deploy).toMatch(/if: steps\.latest\.outputs\.publish == 'true'\n {8}uses: actions\/deploy-pages@v5\n/);
    expect(deploy).toMatch(/ {8}id: latest\n {8}run: \|\n/);
    // 公開の権限は、公開の処理だけが持つ
    expect(text.match(/^.*: (?:read|write)$/gm)?.map((line) => line.trim())).toEqual(['contents: read', 'pages: write', 'id-token: write']);
    expect(check + test).not.toContain('permissions:');
    expect(deploy).toMatch(/environment:\n {6}name: github-pages\n/);
  });

  it('使う Actions と、渡すフォルダーが決めたとおり。同じブランチのものは、順に走らせる', () => {
    expect([...text.matchAll(/uses: (.+)$/gm)].map(([, name]) => name)).toEqual([
      'actions/checkout@v7',
      'actions/setup-node@v7',
      'actions/upload-pages-artifact@v5',
      'actions/checkout@v7',
      'actions/setup-node@v7',
      'actions/deploy-pages@v5',
    ]);
    expect(check).toMatch(/upload-pages-artifact@v5\n {8}with:\n {10}path: dist\n/);
    // どのブランチの push と pull request でも走る。取り出した後に、書き込める鍵を残さない
    expect(text).toMatch(/^on:\n {2}push:\n {4}branches: \['\*\*'\]\n {2}pull_request:\n\n/m);
    for (const job of [check, test]) {
      expect(job).toMatch(/^ {10}persist-credentials: false$/m);
      expect(job).toMatch(/^ {10}node-version: 24$/m);
    }
    expect(text).toMatch(/^concurrency:\n {2}group: ci-\$\{\{ github\.ref \}\}\n {2}cancel-in-progress: false\n {2}queue: max$/m);
  });
});

describe('古い版を公開しない確かめ（REL-01）', () => {
  const work = mkdtempSync(join(tmpdir(), 'cash-gap-lens-latest-'));
  afterAll(() => rmSync(work, { recursive: true }));
  const text = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');
  const script = /id: latest\n {8}run: \|\n((?: {10}.*\n)+)/.exec(text)![1]!.replace(/^ {10}/gm, '');
  /** 手元の人の設定を読まない */
  const env = { PATH: process.env['PATH'], GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'a', GIT_AUTHOR_EMAIL: 'a@example.invalid', GIT_COMMITTER_NAME: 'a', GIT_COMMITTER_EMAIL: 'a@example.invalid' };
  // GitHub の代わりにする、手元のリポジトリ
  const server = join(work, 'owner/repo');
  const git = (...args: readonly string[]): string => {
    const { status, stdout, stderr } = spawnSync('git', ['-C', server, ...args], { encoding: 'utf8', env });
    if (status !== 0) throw new Error(stderr);
    return stdout.trim();
  };
  mkdirSync(server, { recursive: true });
  git('init', '--quiet', '--bare');
  const tree = git('hash-object', '-t', 'tree', '-w', '/dev/null');
  const commit = (message: string, ...parents: readonly string[]): string => git('commit-tree', tree, '-m', message, ...parents.flatMap((parent) => ['-p', parent]));
  const old = commit('古い');
  const latest = commit('新しい', old);
  const other = commit('別のブランチ', latest);
  git('update-ref', 'refs/heads/main', latest);
  git('update-ref', 'refs/heads/other', other);

  /** GitHub と同じ `bash -e` で動かす。publish が無ければ、公開しない */
  const run = (sha: string, { ref = 'refs/heads/main', place = work } = {}) => {
    const output = join(work, 'output');
    writeFileSync(output, '');
    const { status, stdout } = spawnSync('bash', ['-e', '-c', script], { env: { ...env, GITHUB_SERVER_URL: `file://${place}`, GITHUB_REPOSITORY: 'owner/repo', GITHUB_SHA: sha, GITHUB_REF: ref, GITHUB_OUTPUT: output }, encoding: 'utf8' });
    return { status, output: readFileSync(output, 'utf8'), stdout };
  };

  const PUBLISHED = { status: 0, output: 'publish=true\n', stdout: '' };
  /** 公開せずに終わる。どの実行が、なぜ止まったかを知らせる */
  const skipped = (sha: string, ref = 'refs/heads/main') => ({ status: 0, output: '', stdout: `::notice::Not published. This run is for ${sha} on ${ref}. The latest commit on refs/heads/main is ${latest}.\n` });

  it('いちばん新しい main だけを公開する。古い実行のやり直しと、別のブランチは、公開せずに終わる', () => {
    expect(run(latest)).toEqual(PUBLISHED);
    for (const sha of [old, other]) expect(run(sha)).toEqual(skipped(sha));
  });

  it('main と同じコミットでも、`Main` というブランチなら公開しない', () => {
    expect(run(latest, { ref: 'refs/heads/Main' })).toEqual(skipped(latest, 'refs/heads/Main'));
  });

  it.each(['refs/tags/x/refs/heads/main', 'refs/heads/x/refs/heads/main', 'refs/heads/refs/heads/main'])('%s があっても、答えは変わらない', (name) => {
    git('update-ref', name, old);
    expect(git('ls-remote', '.', 'refs/heads/main').split('\n')).toHaveLength(2);
    expect(run(latest)).toEqual(PUBLISHED);
    expect(run(old)).toEqual(skipped(old));
    // main が無ければ、似た名前のものを main とみなさずに、失敗する
    git('update-ref', '-d', 'refs/heads/main');
    expect(run(old)).toEqual({ status: 1, output: '', stdout: '' });
    git('update-ref', 'refs/heads/main', latest);
    git('update-ref', '-d', name);
  });

  it('問い合わせに失敗したら、公開せずに失敗する', () => {
    expect(run(latest, { place: join(work, 'nowhere') })).toEqual({ status: 1, output: '', stdout: '' });
  });
});

const SOURCE = readFileSync(join(root, 'index.html'), 'utf8');
/** 本物の `index.html` の、`meta` の行 */
const METAS = [...SOURCE.matchAll(/<meta [^>]*>/g)].map(([tag]) => tag);
const metaOf = (name: string): string => METAS.find((tag) => tag.includes(`="${name}"`))!;
const contentIn = (name: string): string => /content="([^"]*)"/.exec(metaOf(name))![1]!;
const CARD = readFileSync(join(root, 'public/card.png'));

describe('リンクの見出し（REL-04、設計書 7.8）', () => {
  it('題名はページの題、説明はページの説明と同じ。日本語と英語の両方で書く', () => {
    expect([contentIn('og:title'), contentIn('og:site_name')]).toEqual([/<title>(.*)<\/title>/.exec(SOURCE)![1], TEXTS.ja.title]);
    expect(contentIn('og:description')).toBe(contentIn('description'));
    expect(contentIn('description')).toMatch(/黒字なのに現金が尽きるしくみ[\s\S]*a profitable company can run out of cash/);
  });

  it('場所は公開するサイトで、画像はその中にある', () => {
    const site = 'https://rex0220.github.io/cash-gap-lens/';
    expect([contentIn('og:url'), contentIn('og:image')]).toEqual([site, `${site}card.png`]);
    expect(readFileSync(join(root, 'README.md'), 'utf8')).toContain(`<${site}>`);
  });

  // 窓の中に見えていることは、撮るときに photos.mjs が確かめる
  it('画像の説明の数は、「伸びる会社」が足りなくなる所の計算と同じ。README の同じ場面の写真とも合う。使わない言葉が無い', () => {
    const run = createRun(EXPERIMENTS.find(({ id }) => id === 'growing-1')!.conditions);
    const { month, shortage, state: { balances } } = run.records[run.firstShortage!]!;
    const profit = balances.sales - balances.costOfSales;
    const same = [`元手と利益を足した線が ${man(balances.capital + profit)} まで上がり、現金の線は ${man(shortage!.cash)} で、✕ に「${TEXTS.ja.gap.short(man(shortage!.short))}」とある`, `「${TEXTS.ja.experiments['growing-1']}」が、${month} か月目に、現金が足りなくなって止まった`];
    const alt = contentIn('og:image:alt');
    const photo = /!\[([^\]]+)\]\(docs\/images\/short-ja\.png\)/.exec(readFileSync(join(root, 'README.ja.md'), 'utf8'))![1]!;
    for (const text of [alt, photo]) expect(same.filter((each) => !text.includes(each))).toEqual([]);
    const own = `ここまでの利益の累計は ${man(profit)} で、黒字のまま`;
    expect(alt).toContain(own);
    // ほかの数は、書いていない
    expect([...same, own].reduce((rest, each) => rest.replace(each, ''), alt)).not.toMatch(/\d/);
    for (const tag of METAS) expect(tag).not.toMatch(/初めて|唯一|倒産|for the first time|the only\b|bankrupt/i);
  });

  it('画像は、書いた大きさ', () => {
    expect([CARD.readUInt32BE(16), CARD.readUInt32BE(20)]).toEqual([Number(contentIn('og:image:width')), Number(contentIn('og:image:height'))]);
  });
});

describe('dist の確かめ（REL-01・REL-03・REL-04）', () => {
  const work = mkdtempSync(join(tmpdir(), 'cash-gap-lens-dist-'));
  afterAll(() => rmSync(work, { recursive: true }));
  const good = join(work, 'good');
  const original = (name: string): string => readFileSync(join(root, 'node_modules', name, 'LICENSE'), 'utf8');
  const own = readFileSync(join(root, 'LICENSE'), 'utf8');
  const license = (name: string): string => `## ${name} - 1.0.0 (MIT)\n\n${original(name)}\n\n`;
  const HEAD = `${METAS.join('\n')}<link rel="icon" type="image/svg+xml" href="/cash-gap-lens/favicon.svg" /><title>題 A</title>`;
  const LOADS = '<script type="module" crossorigin src="/cash-gap-lens/assets/index-a_B-1.js"></script><link rel="stylesheet" crossorigin href="/cash-gap-lens/assets/index-c.css">';
  const PAGE = `<!doctype html>\n<html lang="ja"><head>${HEAD}${LOADS}</head><body><div id="root"></div></body></html>\n`;
  mkdirSync(join(good, 'assets'), { recursive: true });
  const files = {
    'index.html': PAGE,
    'favicon.svg': '<svg/>',
    'card.png': CARD,
    'license.txt': own,
    'third-party-licenses.md': `# Licenses\n\n${['react-dom', 'react', 'scheduler'].map(license).join('')}`,
    'tailwindcss-license.txt': original('tailwindcss'),
    'assets/index-a_B-1.js': 'x',
    'assets/index-c.css': 'x',
  };
  for (const [name, content] of Object.entries(files)) writeFileSync(join(good, name), content);
  const argumentsFor = (dir: string, base: string): string[] => [join(root, 'scripts/check-dist.mjs'), dir, '--base', base];
  const run = (dir: string, base = '/cash-gap-lens/') => {
    const { status, stderr } = spawnSync(process.execPath, argumentsFor(dir, base), { encoding: 'utf8' });
    return { status, stderr };
  };
  /** `run` と同じ。終わりを待つ間に、ほかの例も走らせられる */
  const runBeside = (dir: string) => new Promise<{ readonly status: unknown; readonly stderr: string }>((done) => {
    execFile(process.execPath, argumentsFor(dir, '/cash-gap-lens/'), (error, _, stderr) => done({ status: error === null ? 0 : error.code, stderr }));
  });
  let count = 0;
  /** そろったものを写し、1 か所だけ変える。content が null なら消す */
  const spoiled = (name: string, content: string | Buffer | null): string => {
    const dir = join(work, `broken-${(count += 1)}`);
    cpSync(good, dir, { recursive: true });
    mkdirSync(join(dir, name, '..'), { recursive: true });
    if (content === null) rmSync(join(dir, name));
    else writeFileSync(join(dir, name), content);
    return dir;
  };
  const broken = (name: string, content: string | Buffer | null) => run(spoiled(name, content));

  it('そろっていれば通る', () => {
    expect(run(good)).toEqual({ status: 0, stderr: '' });
  });

  it('タグの中は、HTML の空白のどれで区切っても通る', () => {
    for (const space of ['\t', '\n', '\f', '\r', ' \n  ']) {
      const spaced = PAGE.replaceAll(/<(?:script|link|div)[^>]*>/g, (tag) => tag.replaceAll(' ', space));
      expect(broken('index.html', spaced)).toEqual({ status: 0, stderr: '' });
    }
  });

  /** 読む場所か、その印が違うもの */
  const ELSEWHERE = '決めた場所にないものを読んでいる';
  /** 種類（`type`）が違うもの */
  const KIND = '種類の違うものとして読んでいる';
  /** 決めたタグの形でないもの */
  const UNKNOWN = '決めていない書き方がある';
  const APP = '/cash-gap-lens/assets/index-a_B-1.js';
  /** HTML の空白でない文字で区切ったもの。ブラウザーは、スクリプトとも、描く場所とも読まない */
  const SPLIT = ['\u00a0', '\v', '\u3000'].flatMap((space) =>
    ['<script ', '" crossorigin src', '<div ', 'id="root">'].map((from): [string, string | null, string] => ['index.html', PAGE.replace(from, from.endsWith('>') ? `id="root"${space}>` : from.replace(' ', space)), UNKNOWN]),
  );
  it.concurrent.each([
    ['index.html', null, 'index.html が無い'],
    ['index.html', PAGE.replaceAll('"/cash-gap-lens/', '"/'), ELSEWHERE],
    ['index.html', PAGE.replace('/cash-gap-lens/assets/index-c.css', 'https://example.com/a.css'), ELSEWHERE],
    ['index.html', PAGE.replace('/cash-gap-lens/favicon.svg', '/cash-gap-lens/../good/favicon.svg'), ELSEWHERE],
    ['index.html', PAGE.replace('/cash-gap-lens/favicon.svg', '//example.com/cash-gap-lens/favicon.svg'), ELSEWHERE],
    ['index.html', PAGE.replace('/cash-gap-lens/favicon.svg', '/CASH-GAP-LENS/favicon.svg'), ELSEWHERE],
    ['index.html', PAGE.replace(' type="module"', ''), ELSEWHERE],
    ['index.html', PAGE.replace('type="module"', 'type="text/plain"'), ELSEWHERE],
    ['index.html', PAGE.replace('rel="stylesheet"', 'rel="preload"'), ELSEWHERE],
    ['index.html', PAGE.replace('rel="stylesheet"', 'rel="constructor"'), ELSEWHERE],
    // 種類が違うと、ブラウザーは、読んでも使わない
    ['index.html', PAGE.replace('rel="stylesheet"', 'rel="stylesheet" type="text/plain"'), KIND],
    ['index.html', PAGE.replace('rel="stylesheet"', 'rel="stylesheet" type=""'), KIND],
    ['index.html', PAGE.replace('image/svg+xml', 'text/css'), KIND],
    // 別の種類のファイルを読む
    ['index.html', PAGE.replace(APP, '/cash-gap-lens/favicon.svg'), ELSEWHERE],
    ['index.html', PAGE.replace(APP, '/cash-gap-lens/assets/index-c.css'), ELSEWHERE],
    ['index.html', PAGE.replace('/cash-gap-lens/assets/index-c.css', APP), ELSEWHERE],
    ['index.html', PAGE.replace('/cash-gap-lens/favicon.svg', '/cash-gap-lens/license.txt'), ELSEWHERE],
    ['index.html', PAGE.replace(/<script.*<\/script>/, ''), 'スクリプトを読んでいない'],
    ['index.html', PAGE.replace(/<link rel="stylesheet"[^>]*>/, ''), 'スタイルを読んでいない'],
    ['index.html', PAGE.replace('id="root"', 'id="app"'), '画面を描く場所'],
    // 決めたもののほかは、読み解かずに断る。引用符の中の `>` で、読み違えない
    ['index.html', PAGE.replace('</body>', '<img alt=">" src="https://example.org/a"></body>'), UNKNOWN],
    ['index.html', PAGE.replace('</body>', '<img src="https://example.com/a.png"></body>'), UNKNOWN],
    ['index.html', PAGE.replace('</body>', '<iframe srcdoc="x"></iframe></body>'), UNKNOWN],
    ['index.html', PAGE.replace('</body>', '<SCRIPT src="https://example.com/a.js"></SCRIPT></body>'), UNKNOWN],
    ['index.html', PAGE.replace('</body>', '<script>1</script></body>'), UNKNOWN],
    ['index.html', PAGE.replace('<div id="root">', "<div id='root'>"), UNKNOWN],
    ['index.html', PAGE.replace(/<script.*<\/script>/, '<!-- $& -->'), UNKNOWN],
    ['index.html', PAGE.replace('</head>', '<!--x--></head>'), UNKNOWN],
    ['index.html', PAGE.replace(/<script.*<\/script>/, '<title>$&</title>'), UNKNOWN],
    ['index.html', PAGE.replace('<div ', '<div onclick="1" '), '決めていない属性がある'],
    ['index.html', PAGE.replace('<div ', '<div id="other" '), '決めていない属性がある'],
    ['index.html', PAGE.replace('<div ', '<div hidden '), '決めていない属性がある'],
    ['index.html', PAGE.replace('</head>', '<meta http="1" /></head>'), '決めていない属性がある'],
    ['index.html', PAGE.replace('</head>', '<meta http-equiv="refresh" content="0" /></head>'), UNKNOWN],
    ...SPLIT,
    ['assets/index-c.css', 'a{background:url(https://example.com/a.png)}', 'ほかのファイルを読んでいる'],
    ['assets/index-c.css', '@import "https://example.com/a.css";', 'ほかのファイルを読んでいる'],
    // `url()` のほかの読み方も
    ...['url( "a.png")', 'url(/a.png)', 'url("./a.png")', 'image-set("a.png" 1x)', '-webkit-image-set("a.png" 1x)', 'image("a.png")', 'src("a.png")', 'var(--a, "//example.com/a.png")'].map((value): [string, string, string] => ['assets/index-c.css', `a{background:${value}}`, 'ほかのファイルを読んでいる']),
    ...['fetch("/a")', 'window.fetch("/a")', 'import("/a.js")', 'importScripts("/a.js")', 'new XMLHttpRequest', 'new WebSocket(a)', 'new WebTransport(a)', 'new EventSource(a)', 'navigator.sendBeacon(a)', 'fetch?.("/a")', 'fetch ("/a")', 'window.fetch ?. ("/a")'].map((code): [string, string, string] => ['assets/index-a_B-1.js', code, '通信する命令がある']),
    ...['https://example.com/a.js', 'http://example.com', 'wss://example.com', 'https://github.com/rex0220/other', 'https://www.w3.org.example.com/'].map((url): [string, string, string] => ['assets/index-a_B-1.js', `a="${url}"`, `決めていない URL がある: ${url}`]),
    // `https:` を省いた URL
    ...['"', "'", '`'].map((quote): [string, string, string] => ['assets/index-a_B-1.js', `new Image().src=${quote}//example.org/pixel${quote}`, '決めていない URL がある: //example.org/pixel']),
    // 頭の空白は、ブラウザーが無視する
    ...[' ', '\t', '  \\n'].map((space): [string, string, string] => ['assets/index-a_B-1.js', `new Image().src="${space}//cdn.example.org/pixel"`, '決めていない URL がある: //cdn.example.org/pixel']),
    // 初めに、別のファイルを読む書き方
    ...['import"./b.js"', 'import "./b.js";x()', "import x from './b.js'", 'import{a as b}from"./b.js"', 'import*as a from"./b.js"', 'import a,{b}from"./b.js"', 'import {\n  a,\n  b,\n} from "./b.js"', 'export*from"./b.js"', 'export * as a from "./b.js"', 'export{a}from"./b.js"', 'x();import"./b.js"'].map((code): [string, string, string] => ['assets/index-a_B-1.js', code, '別のファイルを読んでいる']),
    // 字の並びで探すと見逃すもの（1J-02）: ASCII でない名前、引用符で囲んだ名前、間の注釈、字の番号で書いたもの
    ...['import あ from "./b.js"', 'import { "a-b" as a } from "./b.js"', 'import/* */"./b.js"', 'export/* */{a}/* */from"./b.js"'].map((code): [string, string, string] => ['assets/index-a_B-1.js', code, '別のファイルを読んでいる: ./b.js']),
    ...['import/* */("/a.js")', 'fetch/* */("/a")', 'f=fetch;f("/a")'].map((code): [string, string, string] => ['assets/index-a_B-1.js', code, '通信する命令がある']),
    ...[' //例え.jp/a', '//[::1]/a', '\\\\\\\\example.org/a', '\\u002f/example.org/a'].map((url): [string, string, string] => ['assets/index-a_B-1.js', `new Image().src="${url}"`, '決めていない URL がある: ']),
    ...['`//${a}/b`', '`https://${a}/b`', '`${a}https://example.org/`', '"https://react.dev/errors/1 https://example.org/"', '"https://github.com/rex0220/cash-gap-lens/../other"'].map((code): [string, string, string] => ['assets/index-a_B-1.js', `a=${code}`, '決めていない URL がある: ']),
    // 読み解けないスクリプトは、確かめられないので断る
    ['assets/index-a_B-1.js', 'a="', '読み解けない'],
    // 埋めたものの後ろにあるものも、見逃さない
    ...['url("data:image/svg+xml,a"),url("//example.com/a.png")', "url('data:,\"'),url(https://example.com/a.png)", 'url(data:,a),url(b.png)'].map((value): [string, string, string] => ['assets/index-c.css', `a{background:${value}}`, 'ほかのファイルを読んでいる']),
    ['license.txt', null, 'Cash Gap Lens の表示が無い'],
    ['license.txt', own.replace('rex0220', 'someone'), 'Cash Gap Lens の表示が無い'],
    ['tailwindcss-license.txt', null, 'tailwindcss の表示が無い'],
    ['tailwindcss-license.txt', original('tailwindcss').slice(0, 400), 'tailwindcss の表示が無い'],
    ['favicon.svg', null, 'favicon.svg が無い'],
    ['assets/index-a_B-1.js', null, 'index-a_B-1.js が無い'],
    ['assets/index-c.css', '', 'index-c.css が無い'],
    ['third-party-licenses.md', null, 'react の表示が無い'],
    ['third-party-licenses.md', files['third-party-licenses.md'].replace(license('react'), ''), 'に、react の表示が無い'],
    ['third-party-licenses.md', files['third-party-licenses.md'].replace(license('react-dom'), ''), 'に、react-dom の表示が無い'],
    ['third-party-licenses.md', files['third-party-licenses.md'].replace(license('scheduler'), '## scheduler - 1.0.0 (MIT)\n'), 'scheduler の表示が無い'],
    // 画面は、スクリプト 1 つとスタイル 1 つだけ
    ['assets/other-1.js', 'x', 'index.html の読まないファイルがある: assets/other-1.js'],
    ['assets/other-1.css', 'x', 'index.html の読まないファイルがある: assets/other-1.css'],
    ['index.html', PAGE.replace(LOADS, LOADS + LOADS), 'スクリプトを 1 つより多く読んでいる: assets/index-a_B-1.js、assets/index-a_B-1.js'],
    ['index.html', PAGE.replace(/<link rel="icon"[^>]*>/, '').replace('</head>', '<script type="module" src="/cash-gap-lens/assets/index-a_B-1.js"></script></head>'), 'スクリプトを 1 つより多く読んでいる'],
    ['index.html', PAGE.replace(/<link rel="icon"[^>]*>/, '$&$&'), 'アイコンを 1 つより多く読んでいる'],
    ['prototypes/viewer.html', 'x', '公開しないはずのファイルがある: prototypes/viewer.html'],
    ['assets/index-a_B-1.js.map', 'x', '公開しないはずのファイルがある: assets/index-a_B-1.js.map'],
  ])('%s を壊すと、見つける（%#）', async (name, content, message) => {
    const { status, stderr } = await runBeside(spoiled(name, content));
    expect(status).toBe(1);
    expect(stderr).toContain(message);
  });

  /** 名前の `meta` を、別のものに替える */
  const swapped = (name: string, to: (tag: string) => string): string => {
    const tag = metaOf(name);
    expect(PAGE.split(tag)).toHaveLength(2);
    return PAGE.replace(tag, () => to(tag));
  };
  const contentOf = (content: string) => (tag: string): string => tag.replace(/content="[^"]*"/, () => `content="${content}"`);
  const other = (tag: string): string => (tag.includes('property=') ? tag.replace('property=', 'name=') : tag.replace('name=', 'property='));
  /** 1 か所だけ壊したものを、その理由で断る */
  const refuses = async (page: string, message: string): Promise<void> => expect(await runBeside(spoiled('index.html', page))).toEqual({ status: 1, stderr: expect.stringContaining(message) });

  const LABELS = ['og:type', 'og:site_name', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:width', 'og:image:height', 'og:image:alt', 'og:locale', 'twitter:card', 'description'];
  const GONE = (name: string): string => `リンクの見出し ${name} が無いか、空`;
  const TWICE = (name: string): string => `同じ名前の meta が 2 つある: ${name}`;
  const SPOILS: readonly (readonly [what: string, to: (tag: string) => string, message: (name: string) => string])[] = [
    ['無い', () => '', GONE],
    ['空の', contentOf(''), GONE],
    ['空白だけの', contentOf(' \n'), GONE],
    ['2 つある', (tag) => tag + tag, TWICE],
    ['後ろに、違う属性でもう 1 つある', (tag) => tag + other(tag), TWICE],
    ['前に、違う属性でもう 1 つある', (tag) => other(tag) + tag, TWICE],
    ['違う属性で書いた', other, () => '違う属性で名前を書いている'],
    // 文字コードの属性で書いたものは、見出しに数えない
    ['文字コードの属性で書いた', (tag) => tag.replace(/(?:property|name)=/, 'charset='), GONE],
  ];
  it.concurrent.each(LABELS.flatMap((name) => SPOILS.map(([what, to, message]) => [what, name, to, message] as const)))('%s見出し %s を断る（REL-04）', async (_, name, to, message) => refuses(swapped(name, to), message(name)));
  it.concurrent.each([
    ...LABELS.filter((name) => name !== 'og:image:alt').map((name) => [name, '別の値'] as const),
    ['og:url', 'https://rex0220.github.io/array-lens/'],
    ['og:url', 'https://rex0220.github.io/cash-gap-lens'],
    ['og:image', '/cash-gap-lens/card.png'],
    ['og:image', 'http://rex0220.github.io/cash-gap-lens/card.png'],
    ['twitter:card', 'summary'],
  ] as const)('リンクの見出し %s が %s なら、断る（REL-04）', async (name, content) => refuses(swapped(name, contentOf(content)), name.endsWith('description') ? 'og:description が、ページの説明と違う' : `リンクの見出し ${name} が ${contentIn(name)} でない: ${content}`));
  it.concurrent.each([
    ['名前が 2 つある', () => swapped('og:title', (tag) => tag.replace('property=', 'name="title" property=')), '名前がちょうど 1 つでない meta がある'],
    ['名前の無い', () => swapped('og:title', (tag) => tag.replace(/property="[^"]*" /, '')), '名前がちょうど 1 つでない meta がある'],
    ['viewport が 2 つある', () => swapped('viewport', (tag) => tag + tag), TWICE('viewport')],
    ['color-scheme が 2 つある', () => swapped('color-scheme', (tag) => tag + tag), TWICE('color-scheme')],
    ['viewport の無い', () => swapped('viewport', () => ''), 'viewport が無いか、空'],
    ['viewport が空の', () => swapped('viewport', contentOf('')), 'viewport が無いか、空'],
    ['viewport が空白だけの', () => swapped('viewport', contentOf(' ')), 'viewport が無いか、空'],
    ['決めていない名前の meta がある', () => swapped('og:title', (tag) => `${tag}<meta name="robots" content="noindex" />`), '決めていない名前の meta がある: <meta name="robots"'],
    ['決めていない見出しがある', () => swapped('og:title', (tag) => `${tag}<meta property="og:audio" content="x" />`), '決めていない名前の meta がある: <meta property="og:audio"'],
    // 文字参照で書くと、ここで比べる字と、ブラウザーが読む字が違う（3B-02）
    ['見出しの名前を、文字参照で重ねた', () => swapped('og:title', (tag) => `<meta property="og:&#116;itle" content="違う題" />${tag}`), '文字参照がある: <meta property="og:&#116;itle"'],
    ['画像の説明が、文字参照の空白だけの', () => swapped('og:image:alt', contentOf('&#32;')), '文字参照がある: <meta property="og:image:alt"'],
    ['題に文字参照がある', () => PAGE.replace('<title>題 A', '<title>題 &#65;'), '文字参照がある: <title>'],
  ] as const)('%sページを断る', async (_, page, message) => refuses(page(), message));

  // `head` の外にあると、貼った先や、ブラウザーが、読まないことがある（3B-01）
  const SHAPES = 'タグの並びが、決めたものと違う';
  it.concurrent.each([...LABELS, 'viewport', 'charset'])('%s の meta が、head の外にあるページを断る（REL-04）', async (name) => {
    const tag = name === 'charset' ? '<meta charset="UTF-8" />' : metaOf(name);
    expect(PAGE.split(tag)).toHaveLength(2);
    for (const [from, to] of [['<body>', `<body>${tag}`], ['</head>', `</head>${tag}`], ['</body>', `${tag}</body>`]] as const) await refuses(PAGE.replace(tag, '').replace(from, to), SHAPES);
  });
  it.concurrent.each([
    ['head の初めに、ほかのタグ', '<head>', '<head><div></div>', SHAPES],
    ['head の初めに、字', '<head>', '<head>あ', '決めていない書き方がある: あ'],
    ['head の初めに、区切らない空白', '<head>', '<head>\u00a0', '決めていない書き方がある: \u00a0'],
    ['head が 2 つ', '</head>', '</head><head></head>', SHAPES],
  ] as const)('%sがあるページを断る。そこで、ブラウザーは head を終える（REL-04）', async (_, from, to, message) => refuses(PAGE.replace(from, to), message));

  const CHARSET = '<meta charset="UTF-8" />';
  it.concurrent.each([
    ['無い', ''],
    ['空の', '<meta charset="" />'],
    ['値の無い', '<meta charset />'],
    ['別の', '<meta charset="shift_jis" />'],
    ['2 つある', CHARSET + CHARSET],
    ['別のものと並ぶ', `<meta charset="shift_jis" />${CHARSET}`],
    ['見出しと一緒に書いた', '<meta charset="UTF-8" name="title" content="Cash Gap Lens" />'],
    ['見出しの名前を書いた', `${CHARSET}<meta charset="og:title" content="Cash Gap Lens" />`],
  ])('%s文字コードの指定を断る', async (_, to) => {
    expect(PAGE.split(CHARSET)).toHaveLength(2);
    await refuses(PAGE.replace(CHARSET, to), '文字コードの指定が、UTF-8 ちょうど 1 つでない');
  });

  /** PNG の部分 1 つ。長さと検査の値は、正しい */
  const chunk = (kind: string, data: Uint8Array = Buffer.alloc(0)): Buffer => {
    const bytes = Buffer.concat([Buffer.alloc(4), Buffer.from(kind), data, Buffer.alloc(4)]);
    bytes.writeUInt32BE(data.length, 0);
    bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4);
    return bytes;
  };
  const MARK = CARD.subarray(0, 8);
  const IEND = chunk('IEND');
  /** 幅、高さ、1 色のビット数、色の種類、圧縮・下ごしらえ・インターレースの種類 */
  const header = (width = 1200, height = 630, ...kinds: readonly number[]): Buffer => {
    const data = Buffer.alloc(13);
    data.writeUInt32BE(width, 0);
    data.writeUInt32BE(height, 4);
    [8, 2, 0, 0, 0].forEach((usual, i) => (data[8 + i] = kinds[i] ?? usual));
    return chunk('IHDR', data);
  };
  /** 絵のデータ。色の数だけのバイトが、幅の数だけ並び、行の初めに 1 バイト付く */
  const pixels = (length = 630 * (1 + 1200 * 3)): Buffer => deflateSync(Buffer.alloc(length));
  /** 1 つの行の初めの印だけを替えた絵。印は、行の色を元に戻す計算の番号で、0〜4 しか無い */
  const marked = (line: number, mark: number): Buffer => {
    const data = Buffer.alloc(630 * 3601);
    data[line * 3601] = mark;
    return deflateSync(data);
  };
  const png = (...parts: readonly Buffer[]): Buffer => Buffer.concat([MARK, ...parts]);
  it.concurrent.each<[what: string, image: Buffer]>([
    ['撮った画像', CARD],
    ['いちばん小さい形の画像', png(header(), chunk('IDAT', pixels()), IEND)],
    ['絵のデータが 2 つに分かれた画像', png(header(), chunk('IDAT', pixels().subarray(0, 1000)), chunk('IDAT', pixels().subarray(1000)), IEND)],
    ['終わりの行の印が 4 の画像', png(header(), chunk('IDAT', marked(629, 4)), IEND)],
    ['透け具合もある画像', png(header(1200, 630, 8, 6), chunk('IDAT', pixels(630 * (1 + 1200 * 4))), IEND)],
  ])('%s は通る（REL-04）', async (_, image) => expect(await runBeside(spoiled('card.png', image))).toEqual({ status: 0, stderr: '' }));
  const turned = (at: number): Buffer => {
    const bytes = Buffer.from(CARD);
    bytes[at]! ^= 1;
    return bytes;
  };
  const UNREADABLE = 'リンクの画像 card.png が無いか、PNG として読めない';
  const PARTIAL = 'リンクの画像 card.png の絵が、終わりまで描けない';
  it.concurrent.each<[what: string, content: Buffer | null, message: string]>([
    ['無い画像', null, UNREADABLE],
    ['空の画像', Buffer.alloc(0), UNREADABLE],
    ['PNG でない画像', Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), CARD.subarray(4)]), UNREADABLE],
    ['途中で切れた画像', CARD.subarray(0, -40), UNREADABLE],
    ['途中が 1 文字だけ違う画像', turned(70_000), UNREADABLE],
    ['終わりの印が無い画像', CARD.subarray(0, -12), UNREADABLE],
    ['後ろに余分のある画像', Buffer.concat([CARD, Buffer.from([0])]), UNREADABLE],
    ['2 つつないだ画像', Buffer.concat([CARD, CARD.subarray(8)]), UNREADABLE],
    ['絵の無い画像', png(header(), IEND), UNREADABLE],
    ['初めの部分が無い画像', png(chunk('IDAT', pixels()), IEND), UNREADABLE],
    ['絵のデータが、間を空けて並ぶ画像', png(header(), chunk('IDAT', pixels().subarray(0, 1000)), chunk('tEXt'), chunk('IDAT', pixels().subarray(1000)), IEND), UNREADABLE],
    ['16 ビットの画像', png(header(1200, 630, 16), chunk('IDAT', pixels(630 * (1 + 1200 * 6))), IEND), UNREADABLE],
    ['色の表を使う画像', png(header(1200, 630, 8, 3), chunk('IDAT', pixels(630 * 1201)), IEND), UNREADABLE],
    ['インターレースの画像', png(header(1200, 630, 8, 2, 0, 0, 1), chunk('IDAT', pixels()), IEND), UNREADABLE],
    // 長さも検査の値も正しいが、撮った画像には無い部分がある
    ['知らない部分のある画像', png(header(), chunk('ABCD', Buffer.from([1])), chunk('IDAT', pixels()), IEND), UNREADABLE],
    ['絵の前に説明の付いた画像', png(header(), chunk('tEXt', Buffer.from('a')), chunk('IDAT', pixels()), IEND), UNREADABLE],
    ['絵の後に説明の付いた画像', png(header(), chunk('IDAT', pixels()), chunk('tEXt', Buffer.from('a')), IEND), UNREADABLE],
    ['終わりの部分に中身のある画像', png(header(), chunk('IDAT', pixels()), chunk('IEND', Buffer.from([1]))), UNREADABLE],
    ['初めの行の印が 5 の画像', png(header(), chunk('IDAT', marked(0, 5)), IEND), PARTIAL],
    ['終わりの行の印が 5 の画像', png(header(), chunk('IDAT', marked(629, 5)), IEND), PARTIAL],
    ['途中の行の印が 255 の画像', png(header(), chunk('IDAT', marked(300, 255)), IEND), PARTIAL],
    // 部分の形も検査の値も正しいが、絵が無い
    ['絵の中身が空の画像', png(header(), chunk('IDAT'), IEND), PARTIAL],
    ['展開できない画像', png(header(), chunk('IDAT', Buffer.from('絵ではないもの')), IEND), PARTIAL],
    ['展開の途中で切れる画像', png(header(), chunk('IDAT', pixels().subarray(0, -20)), IEND), PARTIAL],
    ['1 行足りない画像', png(header(), chunk('IDAT', pixels(629 * 3601)), IEND), PARTIAL],
    ['1 バイト多い画像', png(header(), chunk('IDAT', pixels(630 * 3601 + 1)), IEND), PARTIAL],
    ['横長の画像', png(header(1280), chunk('IDAT', pixels(630 * (1 + 1280 * 3))), IEND), 'リンクの画像 card.png が 1200×630 でない: 1280×630'],
    ['縦だけが違う画像', png(header(1200, 628), chunk('IDAT', pixels(628 * 3601)), IEND), 'リンクの画像 card.png が 1200×630 でない: 1200×628'],
    ['縦と横が逆の画像', png(header(630, 1200), chunk('IDAT', pixels(1200 * (1 + 630 * 3))), IEND), 'リンクの画像 card.png が 1200×630 でない: 630×1200'],
  ])('%s を断る（REL-04）', async (_, content, message) => expect(await runBeside(spoiled('card.png', content))).toEqual({ status: 1, stderr: expect.stringContaining(message) }));

  it('撮った画像の絵は、1 色の板でない', () => {
    const parts: Buffer[] = [];
    for (let at = 8; at < CARD.length; at += 12 + CARD.readUInt32BE(at)) if (CARD.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(CARD.subarray(at + 8, at + 8 + CARD.readUInt32BE(at)));
    expect(new Set(inflateSync(Buffer.concat(parts))).size).toBeGreaterThan(100);
  });

  it('スタイルの種類は、正しく書いてあっても通る', () => {
    expect(broken('index.html', PAGE.replace('rel="stylesheet"', 'rel="stylesheet" type="text/css"'))).toEqual({ status: 0, stderr: '' });
  });

  it('スタイルに埋めたものと、同じ文書の中を指すもの、注釈の中の URL は通る。スクリプトの中の、決めた URL も通る', () => {
    expect(broken('assets/index-c.css', '/*! https://example.com */a{fill:url(#a);mask:url( "#a");background:url("data:image/png;base64,AA")}')).toEqual({ status: 0, stderr: '' });
    expect(broken('assets/index-a_B-1.js', 'a=["http://www.w3.org/2000/svg","https://react.dev/errors/1","https://github.com/rex0220/cash-gap-lens/blob/main/README.md"];prefetch(a)')).toEqual({ status: 0, stderr: '' });
  });

  it.each(['"', "'", ''])('スタイルに埋めた SVG は、中に名前の URL があっても通る（囲み: %j）', (quote) => {
    const svg = quote === '"' ? "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E" : 'data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27/%3E';
    expect(broken('assets/index-c.css', `a{background:url(${quote}${svg}${quote}) no-repeat}`)).toEqual({ status: 0, stderr: '' });
  });

  it('スクリプトの中の、読み込みでない import・export は通る', () => {
    expect(broken('assets/index-a_B-1.js', 'a="import data from here";b={import:"x",export:"y"};c.import="z";d="export the books";important="w";import_from="v";export{a as b};')).toEqual({ status: 0, stderr: '' });
    // 画面の文にある、ただの言葉（1J-02）
    expect(broken('assets/index-a_B-1.js', 'a="Click import";b="use import (a)";c="fetch (it)";d=`WebSocket ${a}`;e=/import "a"/;f=import.meta.url')).toEqual({ status: 0, stderr: '' });
  });

  it('スクリプトの中の、URL でない `//` は通る', () => {
    expect(broken('assets/index-a_B-1.js', 'a="a//b";b="// x";c=/[/]/;d="//";e=`${a}//b`;//注釈 https://example.com/')).toEqual({ status: 0, stderr: '' });
  });

  // アイコンが無くても、数を取り違えない
  it.each(['', PAGE.match(/<link rel="icon"[^>]*>/)![0]])('スクリプトかスタイルが 2 つに分かれ、どちらも読んでいても、断る（消すもの: %j）', (gone) => {
    const dir = join(work, 'split');
    for (const [name, tag, message] of [
      ['other-1.js', '<script type="module" src="/cash-gap-lens/assets/other-1.js"></script>', 'スクリプトを 1 つより多く読んでいる: assets/other-1.js、assets/index-a_B-1.js'],
      ['other-1.css', '<link rel="stylesheet" href="/cash-gap-lens/assets/other-1.css" />', 'スタイルを 1 つより多く読んでいる: assets/other-1.css、assets/index-c.css'],
    ] as const) {
      rmSync(dir, { recursive: true, force: true });
      cpSync(good, dir, { recursive: true });
      writeFileSync(join(dir, `assets/${name}`), 'x');
      writeFileSync(join(dir, 'index.html'), PAGE.replace(gone, '').replace('</title>', `</title>${tag}`));
      const { status, stderr } = run(dir);
      expect([status, stderr.trim()]).toEqual([1, `index.html が、${message}`]);
    }
  });

  it('別の場所のために作ったものは通さない', () => {
    expect(run(good, '/other/').status).toBe(1);
  });

  it('置く場所を省くと、サイトの根に置くものとして見る', () => {
    writeFileSync(join(good, 'index.html'), PAGE.replaceAll('"/cash-gap-lens/', '"/'));
    expect(spawnSync(process.execPath, [join(root, 'scripts/check-dist.mjs'), good]).status).toBe(0);
  });
});
