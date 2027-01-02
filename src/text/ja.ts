// 日本語の文。数は、呼ぶ側が書いた文字（format.ts）で受け取る。
import type { Account, Kind, Loan } from '../engine';
import type { GuideFacts, Payment } from '../explain';
import type { ExperimentId } from '../samples';
import type { ShareProblem } from '../share/url';
import { man } from './format';
import { storyJa } from './story-ja';

const kinds: Readonly<Record<Kind, string>> = {
  start: '始まり',
  order: '受注',
  advance: '前金の入金',
  work: '開発を進める',
  deliver: '納品',
  'receive-late': '遅れた入金',
  receive: '入金',
  late: '入金の遅れ',
  borrow: '借入',
  'pay-cost': '原価の支払い',
  repay: '借入の返済',
  shortage: '不足',
  'top-up': '足した元手',
};

/** 不足と、足した元手の名前に添える、どの支払いか */
const payments: Readonly<Record<Payment, string>> = { 'pay-cost': '原価の支払い', repay: '返済' };

const experiments: Readonly<Record<ExperimentId, string>> = {
  'flat-1': '横ばいの会社',
  'growing-1': '伸びる会社',
  'limit-1': '伸びの上限',
  'early-receipt-1': '入金を早める',
  'advance-1': '前金をもらう',
  'late-payment-1': '支払いを遅らせる',
  'loan-1': '借りてつなぐ',
  'long-1': '開発が長い会社',
  'long-advance-1': '長い開発で前金をもらう',
  'delay-first-1': '1 か月目の代金の遅れ',
  'delay-sixth-1': '6 か月目の代金の遅れ',
};

const loan: Readonly<Record<keyof Loan, string>> = { amount: '借りる額', borrowMonth: '借りる月', repayMonth: '返す月' };

const accounts: Readonly<Record<Account, string>> = {
  cash: '現金',
  receivable: '売掛金',
  workInProgress: '仕掛品（作りかけ）',
  costOfSales: '売上原価',
  payable: '買掛金',
  advances: '前受金',
  loan: '借入金',
  capital: '資本金（元手）',
  sales: '売上',
};

/** 見どころに書く、「前」の会社の初めの不足 */
const shortBefore = ({ before }: GuideFacts): string => `「前」は、${before!.month} か月目に ${man(before!.short)} 足りなかった。`;
/** 実験の見どころ（UI-18）。結末は書かない。数は、文ごとに要るものが違うので、円のままで受け取る */
const looks: Readonly<Record<ExperimentId, (facts: GuideFacts) => string>> = {
  'flat-1': () => '売上は毎月同じで、毎月、利益が出る。「Step ▶」で進めて、月末の現金が、いつまで減り、いつから増えるかを見る。',
  'growing-1': () => '売上も利益も、毎月増える。「Step ▶」で進めて、現金がどう動くかを、点線の「前」（売上が毎月同じ会社）と見比べる。',
  'limit-1': (f) => `売上が毎月 ${man(f.growth)} ずつ増える。「Step ▶」で進めて、月末の現金が、いちばん少ない月を見る。次に「伸び（月）」を ${man(f.growth + 10_000)} に上げて、もう一度進める。`,
  'early-receipt-1': (f) => `${shortBefore(f)}代金が 1 か月早く入ると、足りるか。${f.before!.month} か月目までの利益の累計が、「前」と違うかも見る。`,
  'advance-1': (f) => `${shortBefore(f)}売上の ${f.advanceRate}% を、注文のときに受け取ると、足りるか。すき間の大きさも見比べる。`,
  'late-payment-1': (f) => `${shortBefore(f)}原価を 1 か月遅く払うと、足りるか。待ってもらった分のすき間は、取引先へ移る。`,
  'loan-1': (f) => `${shortBefore(f)}${f.loan!.borrowMonth} か月目に ${man(f.loan!.amount)} を借りると、足りるか。${f.loan!.repayMonth} か月目に返した後の現金も見る。`,
  'long-1': (f) => `注文を受けてから納品まで ${f.developmentMonths} か月。初めは、月末の現金が、点線の「前」より多い。「Step ▶」で進めて、いつまで続くか、作りかけがいくらたまるかを見る。`,
  'long-advance-1': (f) => `${shortBefore(f)}まだ納品していない相手から、代金の ${f.advanceRate}% を先に受け取ると、足りるか。`,
  'delay-first-1': ({ late }) => `「前」と同じだけ売る。${late!.deal} か月目の代金 ${man(late!.amount)} が、予定の ${late!.due} か月目でなく、${late!.receipt} か月目に入る。${late!.due} か月目の支払いと、利益の累計を、「前」と見比べる。`,
  'delay-sixth-1': ({ late }) => `${late!.deal} か月目の代金 ${man(late!.amount)} が、予定の ${late!.due} か月目でなく、${late!.receipt} か月目に入る。${late!.due} か月目の支払いと、${late!.due}・${late!.receipt} か月目の月末の現金を、「前」と見比べる。`,
};

export const ja = {
  title: 'Cash Gap Lens',
  /** 言語を選ぶボタンの組の、読み上げの名前 */
  language: '言語',
  /** 続けて書く文と文の間。日本語では、何も入れない */
  space: '',
  /** 並べて書くものの間 */
  comma: '、',
  experiment: '実験',
  /** いつも出す注意（UI-20） */
  madeUp: '数字は仮のもの。自分の会社の予測や診断には使えない。',
  /** 欄の中に、送らないと見えない続きがある印（UI-21） */
  more: '▼ 続き',
  experiments,
  /** どの実験とも同じでない条件 */
  custom: '自分で決めた条件',
  /** 金額の単位。`unitIs` は、式の欄で上に添える */
  unit: '万円',
  unitIs: '単位',
  month: (month: number): string => (month === 0 ? '始まり' : `${month} か月目`),
  kinds,
  /** いる所の名前（履歴の読み上げ）。不足と足した元手には、どの支払いかも書く。同じ月に 2 回あっても、同じ名前にならない（5.14） */
  at: (month: number, kind: Kind, payment: Payment | null): string => {
    if (month === 0) return kinds.start;
    return `${month} か月目・${payment === null ? kinds[kind] : kind === 'shortage' ? `${payments[payment]}で不足` : `${kinds[kind]}（${payments[payment]}）`}`;
  },
  /** 文の途中に書く、取引の言い方 */
  in: (month: number, kind: Kind): string => (month === 0 ? kinds.start : `${month} か月目の${kinds[kind]}`),

  /** 共有 URL（設計書 5.12・5.14） */
  share: {
    copy: 'URL をコピー',
    copyNote: 'いまの条件と、いる所を、図の見え方ごと開ける URL をコピーする。開くと、結末も出る。',
    copied: 'コピーしました',
    manual: '自動でコピーできなかった。この URL を選んで、コピーする。',
    address: 'コピーする URL',
    problems: {
      unreadable: '共有 URL を読めなかった。途中で切れているか、書き換わっている。',
      newer: 'この共有 URL は、新しい版の Cash Gap Lens で作られている。ページを読み直すと、開けることがある。',
      'out-of-range': 'この共有 URL は、値が範囲の外なので、開けない。',
      conflict: 'この共有 URL は、値の組み合わせが正しくないので、開けない。',
    } satisfies Record<ShareProblem, string>,
    /** 開けなかったときに、代わりに出しているもの */
    start: (experiment: string): string => `代わりに、実験「${experiment}」を出している。`,
    same: '画面は、そのまま。',
    close: '閉じる',
  },

  controls: {
    title: '操作',
    run: '▶ Run',
    pause: '⏸ Pause',
    stepBack: '◀ Step Back',
    step: 'Step ▶',
    unit: '1 回に進むのは',
    units: { transaction: '1 件', month: '1 か月' },
    more: 'ほかの操作',
    speed: '1 秒に',
    /** 速さを選ぶボタンの組の、読み上げの名前 */
    speedIs: '1 秒に進む回数',
    speeds: { 0.5: '½', 1: '1', 2: '2' },
    times: '回',
    reset: 'Reset',
    toShortage: '足りなくなる直前へ',
    history: '履歴',
    /** 履歴のつまみの、読み上げの値 */
    clock: (month: number): string => `${month} / 36 か月目`,
    whatIf: (added: string): string => `仮の続き（${added} を足した）`,
    why: {
      needsTopUp: '現金が足りず、支払えない。足りない分を元手に足すか、条件を変えると、続けられる。',
      atEnd: '36 か月の終わり。',
      atStart: 'ここが始まり。',
      notMoved: 'まだ 1 つも進めていない。',
      noShortage: 'この条件では、36 か月の中で、足りなくなることは無い。',
    },
  },

  conditions: {
    capital: '初めの元手',
    growth: '伸び（月）',
    costRate: '原価の割合',
    advanceRate: '前金',
    receiptLag: '入金',
    paymentLag: '支払い',
    developmentMonths: '開発',
    delay: '遅れる代金',
    /** 幅 768〜1199 ピクセルの窓で、目に見えるほうの名前 */
    delayShort: '遅れ',
    /** 遅れの月数の、読み上げの名前と、選べないわけ */
    delayMonths: '遅れの月数',
    noDelay: '遅れる代金を選ぶと、決められる。',
    loan: '借入',
    ...loan,
    lags: ['当月末', '翌月末', '翌々月末'] as readonly string[],
    /** 開発の月数の値 */
    months: (months: number): string => `${months} か月`,
    noLoan: '無し',
    hasLoan: 'あり',
    /** 遅れる代金の全部を、1 つに書く */
    wholeDelay: (deal: number, months: number): string => `${deal} か月目（${months} か月遅れ）`,
    /** 借入の全部を、1 つに書く */
    wholeLoan: (amount: string, borrowMonth: number, repayMonth: number): string => `${amount}（${borrowMonth} か月目に借り、${repayMonth} か月目に返す）`,
    money: (written: string): string => `${written} 万円`,
  },

  outcome: {
    lead: 'この条件では（単位: 万円）: ',
    short: (month: number, payment: Payment, short: string): string => `${month} か月目の${kinds[payment]}で ${short} 足りない`,
    enough: (lowest: string, months: readonly number[]): string => `36 か月、足りる。月末の現金の最少は ${lowest}（${months.join('・')} か月目）`,
    between: ' ／ ',
    /** `isShortAbove` は、上限より上が、どれも不足するか（DEF-03）。開発が 1 か月なら、いつもそうなる */
    limit: { limit: (growth: string, isShortAbove: boolean): string => `伸びの上限は ${growth}。${isShortAbove ? 'それより上は、50 まで、どれも不足する' : 'それより上にも、足りる所がある'}`, 'short-at-zero': (): string => '伸び 0 でも不足する', 'none-in-range': (): string => '伸び 50 まで、不足しない' },
    within: '（36 か月の中で調べた結果）',
  },

  /** 解説の欄。場面ごとの文は story-ja.ts */
  story: {
    ...storyJa,
    title: '解説',
    profit: '利益',
    cash: '現金',
    still: '動かない',
    /** 動いた額の単位。日本語では、文の中に「万円」と書くので、付けない */
    unit: null as string | null,
    entry: '仕訳（帳簿に書くこと）',
    noEntry: '帳簿は動かないので、仕訳は無い。',
    debit: '借方（左）',
    credit: '貸方（右）',
    accounts,
    /** 初めて着いた不足と、足した後に戻ってきた不足 */
    topUp: (short: string): string => `${short} を元手に足して続ける`,
    goOn: (short: string): string => `${short} を足した続きへ`,
    unpaid: 'まだ入金されていない売上',
    toDelivery: (month: number, amount: string, isOverdue: boolean): string => `${month} か月目の納品（${amount}${isOverdue ? '、遅れ' : ''}）へ`,
    /** 開発が 2 か月以上の会社の、2 つの組の見出しと、その中のボタン（設計書 6.9）。月は、どちらも注文を受けた月 */
    waiting: '入金を待つ注文（納品した所へ）',
    works: '作りかけの注文（受けた所へ）',
    toLot: (month: number, amount: string, isOverdue: boolean): string => `${month} か月目（${amount}${isOverdue ? '、遅れ' : ''}）`,
  },

  guide: {
    lead: '見どころ: ',
    looks,
  },
  /** 結末を伏せている間（UI-19） */
  veil: {
    line: '結末は、まだ伏せてある。進めて確かめるか、',
    reveal: '結末を見る',
    cell: '伏せてある',
    tab: '結末と上限は、まだ伏せてある。',
    /** 分かれ目が無く、「前」は足りる。いつまで同じかを言うと、「後」が足りるかどうかが分かる */
    noSplit: { profit: '利益は、どちらも同じ。', cash: '現金は、どちらも同じ。' },
  },

  /** 図を選ぶボタンの組の、読み上げの名前 */
  chooseFigure: '大きく見る図',
  gap: {
    title: 'すき間の図',
    ahead: '先も見せる',
    /** 範囲を選ぶボタンの組の、読み上げの名前。`months` は、その横に書く単位 */
    span: '見る範囲（か月）',
    months: 'か月',
    tooNarrow: (month: number): string => `いまの ${month} か月目が、入らない。`,
    equity: '元手＋利益',
    cash: '現金',
    gap: 'すき間',
    short: (short: string): string => `${short} 足りない`,
    /** 「前」が不足して止まった所 */
    stopped: '前: ここで不足',
    /** 読み上げの名前 */
    name: (equity: string, cash: string, gap: string, short: string | null, isComparing: boolean): string => `すき間の図。元手＋利益 ${equity} 万円、現金 ${cash} 万円、すき間 ${gap} 万円${short === null ? '' : `。支払いに ${short} 万円足りない`}${isComparing ? '。「前」の 2 本の線を、点線で重ねている' : ''}`,
    now: (gap: string, equity: string, cash: string): string => `すき間 ${gap}（元手＋利益 ${equity} − 現金 ${cash}）。`,
    note: '0 より下は、いま買掛金などをすべて返すとしたら足りない分。実際に支払えない所には ✕ が付く。',
    /** 開発が 2 か月以上の会社。作りかけの塗りは、隠れることが多い（設計書の P39） */
    covered: '現金の線より下では、売掛金と作りかけの上に、買掛金などを重ねて塗る。',
    /** 支払いが翌月末のとき（EXP-01）。すき間があるときと、入金が当月末で開発が 1 か月の、すき間が無いとき */
    moved: '支払いを待ってもらう分だけ、すき間は小さくなる。その分が取引先へ移るだけで、取引先の入金は 1 か月遅くなる。',
    later: '支払いを待ってもらう分だけ、現金が多く残る。その分、取引先の入金は 1 か月遅くなる。',
  },

  flow: {
    title: '取引の流れ',
    /** 読み上げの名前。数は、まだ入金されていない売上と、まだ払っていない原価 */
    name: (receivables: number, receivable: string, payables: number, payable: string): string => `取引の流れ。まだ入金されていない売上 ${receivables} 件、${receivable} 万円。まだ払っていない原価 ${payables} 件、${payable} 万円`,
    /** 行のボタンの、読み上げの名前。`late` は、代金の遅れる注文だけに足す文（下の `lateRow`）。ほかでは空 */
    row: (month: number, sales: string, late: string): string => `${month} か月目の注文 ${sales} 万円。${late}納品の直後へ`,
    /** 開発が 2 か月以上の会社（UI-15）。読み上げの名前に足す文と、行のボタンの名前 */
    works: (works: number, spent: string): string => `。作りかけの注文 ${works} 件、そこまでの原価 ${spent} 万円`,
    longRow: (month: number, sales: string, costs: readonly string[], late: string, isDelivered: boolean): string => `${month} か月目の注文 ${sales} 万円。月ごとの原価は ${costs.join('、')} 万円。${late}${isDelivered ? '納品の直後へ' : 'まだ納品していない。注文を受けた所へ'}`,
    /** 作りかけの棒の中の字 */
    work: (spent: string): string => `作りかけ ${spent}`,
    none: '注文が入ると、1 件が 1 行で出る。',
    note: '上の段は代金が入るまで、下の段は原価を払うまで。納品まで進んだ行を押すと、その納品の直後へ移る。薄い紫の丸が納品、右の端の丸が入金と支払いで、白抜きはまだのもの。',
    advance: '納品の前の丸は、前金。上の段の額は、前金を除いた残り。',
    /** 開発が 2 か月以上の会社の、図の下の説明（設計書 6.8） */
    long: {
      note: '上の段は、作りかけの間と、代金が入るまで。境の薄い紫の丸が納品。下の段は、まだ払っていない原価がある間で、丸が毎月の支払い。白い丸は済んだもの、白抜きはまだのもの。右の端の額は、入る代金と、原価の全部。行を押すと、一度でも納品まで進んだ注文は、納品の直後へ、まだなら、注文を受けた所へ移る。',
      advance: '注文を受けた所の丸は、前金。上の段の額は、前金を除いた残り。',
    },
    loan: '借入と返済は、注文につながらないので、ここには出ない。',
    /** 遅れる代金（UI-25、設計書 8.8）。棒の右の額に添える字、図の下の説明、図の読み上げの名前と、行の名前に足す文。`due` は予定の月、`receipt` は入る月 */
    late: '遅れ',
    lateNote: (month: number, due: number, receipt: number): string => `白い縦の線は、${month} か月目の代金の予定（${due} か月目の月末）。入るのは ${receipt} か月目。`,
    lateName: (month: number, amount: string, due: number, receipt: number): string => `。入金の遅れ: ${month} か月目の代金 ${amount} 万円。予定は ${due} か月目、入るのは ${receipt} か月目`,
    lateRow: (due: number, receipt: number): string => `代金の予定は ${due} か月目、入るのは ${receipt} か月目。`,
  },

  values: {
    title: '値の欄',
    tabs: { tables: '3 つの表', versus: '比べる', history: '履歴', limit: '結末と上限' },
    thisMonth: 'この月',
    total: '累計',
    sum: '合計',
    /** 損益計算書 */
    profitAndLoss: { title: '損益計算書', about: 'いくらもうけたか', sales: '売上', costOfSales: '売上原価', profit: '利益' },
    /** 貸借対照表 */
    balanceSheet: { title: '貸借対照表', about: 'いま何を持ち、どこから来たか', has: '持っているもの', from: 'どこから来たか', cash: '現金', receivable: '売掛金', workInProgress: '仕掛品（作りかけ）', payable: '買掛金', advances: '前受金', loan: '借入金', capital: '資本金（元手）', profit: '利益の累計' },
    /** 現金の動き */
    cashFlow: { title: '現金の動き', about: 'いくら入り、いくら出たか', opening: '始めの現金', advances: '前金', receipts: '入金', costPayments: '原価の支払い', operating: '営業の合計', capital: '元手', borrowed: '借入', repaid: '返済', financing: '財務の合計', closing: '終わりの現金' },
    history: { name: '着いたことのある取引の一覧', kind: '取引', amount: '額', cash: '現金', profit: '利益の累計' },
    needed: {
      enough: 'いまの初めの元手で足りる。',
      /** `exact` は、切り上げる前の額。同じなら `null` */
      more: (capital: string, exact: string | null): string => `初めの元手が ${capital} あれば、36 か月、足りる${exact === null ? '' : `（ちょうどの額は ${exact}）`}。`,
      tooMuch: (capital: string, max: string, exact: string | null): string => `36 か月、足りるには、初めの元手が ${capital} 要る${exact === null ? '' : `（ちょうどの額は ${exact}）`}。この画面で選べる ${max} より多い。`,
    },
  },

  /** 比べる（UI-05、CMP-01〜06） */
  versus: {
    title: '比べる',
    name: '「前」と「後」の、同じ所の額と、36 か月の結果',
    before: '前',
    after: '後',
    difference: '差',
    rows: { cash: '現金', profit: '利益の累計', receivable: '売掛金', workInProgress: '作りかけ' },
    lowest: '最少の現金',
    limit: '伸びの上限',
    short: (short: string): string => `${short} 足りない`,
    limits: { 'short-at-zero': '0 でも不足する', 'none-in-range': '50 まで不足しない' },
    toSplit: { profit: '利益の分かれ目へ', cash: '現金の分かれ目へ' },
    splitAt: (place: string, before: string, after: string): string => `${place}（前 ${before}、後 ${after}）`,
    /** 図の ◇ の、読み上げの名前 */
    splitName: (to: string, at: string): string => `${to}。${at}`,
    noSplit: {
      profit: (isCut: boolean): string => `利益は、${isCut ? 'どちらかが不足するまで' : '36 か月'}、ずっと同じ。`,
      cash: (isCut: boolean): string => `現金は、${isCut ? 'どちらかが不足するまで' : '36 か月'}、ずっと同じ。`,
    },
    /** 開発の月数が違う 2 つの、月末の現金の入れ替わり（EXP-05）。`since` は、初めて差が付いた月、`first` は、そのとき多かったほう */
    crossing: (month: number, since: number, first: 'before' | 'after', before: string, after: string): string => `月末の現金は、${since === 1 ? '初めは' : `初めて差が付いた ${since} か月目は`}「${first === 'before' ? '前' : '後'}」が多く、${month} か月目に逆になる（前 ${before}、後 ${after}）。`,
    noCrossing: (isCut: boolean): string => `月末の現金は、${isCut ? 'どちらかが不足するまで' : '36 か月'}、逆にならない。`,
    stoppedAt: (month: number, payment: Payment): string => `「前」は、${month} か月目の${kinds[payment]}で不足して止まった。上の「前」は、その手前の額。`,
    topUps: (added: string): string => `「後」は、足した元手 ${added} を含む。`,
    noBefore: '「前」がまだ無い。条件を変えると、変える前が「前」になる。',
    off: '比べていない。「前」は残っている。',
    turnOn: '「比べる」を入れる',
    keep: 'いまの条件を「前」にする',
    /** 図の下の説明 */
    lines: (hasShortage: boolean): string => `点線は「前」${hasShortage ? '、丸の付いた ✕ は「前」の不足' : ''}。`,
    different: '「前」と違う条件は、',
    same: '無い（同じ条件）',
    stop: '。',
    many: '違いが 2 つ以上あるので、どちらの条件のせいかは、この比べだけでは決められない。',
  },

  /** 眺める（UI-11） */
  gaze: {
    title: '眺める',
    open: '⛶ 眺める',
    note: '窓いっぱいのすき間の図で、11 の実験が順に進む。',
    back: '戻る（Esc）',
    within: '12 か月目までの紹介',
    end: (month: number): string => (month === 0 ? kinds.start : `${month} か月目の終わり`),
    short: (month: number, payment: Payment, short: string): string => `${month} か月目の${kinds[payment]}で ${short} 足りない`,
    /** その実験で見る所 */
    looks: {
      'flat-1': '売上が毎月同じ。すき間が広がるのは 2 か月目までで、その後は、現金が増えていく。',
      'growing-1': '売上が毎月伸びる。点線の「前」より利益は多いのに、現金が先に足りなくなる。',
      'limit-1': '足りる中で、いちばん速い伸び。すき間は広がり続け、現金は 0 まで減ってから増える。',
      'early-receipt-1': '同じ伸びで、代金が 1 か月早く入る。すき間が小さく、足りなくならない。',
      'advance-1': '同じ伸びで、注文のときに代金の 30% を受け取る。その分、すき間が小さい。',
      'late-payment-1': '同じ伸びで、支払いを 1 か月待ってもらう。小さくなったすき間の分は、取引先へ移っただけ。',
      'loan-1': '同じ伸びで、3 か月目に借り、12 か月目に返す。借りている間だけ、すき間を借入金が埋める。',
      'long-1': '受けてから納品まで 4 か月。初めは「前」より現金が多いが、納品の前の原価が重なり、代金が入る前に足りなくなる。',
      'long-advance-1': '同じ 4 か月の開発で、注文のときに代金の 30% を受け取る。まだ納品していない相手から、先に受け取ったお金。',
      'delay-first-1': '売上は毎月同じ。1 か月目の代金だけが、1 か月遅れて入る。',
      'delay-sixth-1': '売上は毎月同じ。6 か月目の代金だけが、1 か月遅れて入る。',
    } satisfies Record<ExperimentId, string>,
  },

  equation: {
    title: '式の欄',
    terms: { cash: '現金', capital: '元手', profit: '利益の累計', receivable: '売掛金', workInProgress: '作りかけ', payable: '買掛金', advances: '前受金', loan: '借入金' },
    /** 短い説明（GEN-05）。貸借対照表にも添える */
    hints: { cash: '手元のお金', capital: '初めと足した分', profit: '売上 − 原価', receivable: '未入金の売上', workInProgress: '納品前の原価', payable: '未払いの代金', advances: '納品前の入金', loan: '返すお金' },
    parts: (first: string, added: string): string => `${first}＋足した ${added}`,
  },
};
export type Text = typeof ja;
