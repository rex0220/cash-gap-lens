// 日本語の文。数は、呼ぶ側が書いた文字（format.ts）で受け取る。
import type { Kind, Loan } from '../engine';
import type { Ending } from '../explain';
import type { ExperimentId } from '../samples';

type Payment = Extract<Ending, { kind: 'short' }>['payment'];

const kinds: Readonly<Record<Kind, string>> = {
  start: '始まり',
  order: '受注',
  advance: '前金の入金',
  deliver: '納品',
  receive: '入金',
  borrow: '借入',
  'pay-cost': '原価の支払い',
  repay: '借入の返済',
  shortage: '不足',
  'top-up': '足した元手',
};

const experiments: Readonly<Record<ExperimentId, string>> = {
  'flat-1': '横ばいの会社',
  'growing-1': '伸びる会社',
  'limit-1': '伸びの上限',
  'early-receipt-1': '入金を早める',
  'advance-1': '前金をもらう',
  'late-payment-1': '支払いを遅らせる',
  'loan-1': '借りてつなぐ',
};

const loan: Readonly<Record<keyof Loan, string>> = { amount: '借りる額', borrowMonth: '借りる月', repayMonth: '返す月' };

export const ja = {
  title: 'Cash Gap Lens',
  experiment: '実験',
  experiments,
  /** 7 つの実験の、どれとも同じでない条件 */
  custom: '自分で決めた条件',
  /** 金額の単位。`unitIs` は、式の欄で上に添える */
  unit: '万円',
  unitIs: '単位',
  month: (month: number): string => (month === 0 ? '始まり' : `${month} か月目`),
  kinds,
  /** いる所の言い方。解説の題、履歴の読み上げ */
  at: (month: number, kind: Kind): string => (month === 0 ? kinds.start : `${month} か月目・${kinds[kind]}`),
  /** まだ作っていない欄 */
  pending: '準備中',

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
    loan: '借入',
    ...loan,
    lags: ['当月末', '翌月末', '翌々月末'] as readonly string[],
    noLoan: '無し',
    hasLoan: 'あり',
    money: (written: string): string => `${written} 万円`,
  },

  outcome: {
    lead: 'この条件では（単位: 万円）: ',
    short: (month: number, payment: Payment, short: string): string => `${month} か月目の${kinds[payment]}で ${short} 足りない`,
    enough: (lowest: string, months: readonly number[]): string => `36 か月、足りる。月末の現金の最少は ${lowest}（${months.join('・')} か月目）`,
    between: ' ／ ',
    limit: { limit: (growth: string): string => `伸びの上限は ${growth}。それより上は、50 まで、どれも不足する`, 'short-at-zero': (): string => '伸び 0 でも不足する', 'none-in-range': (): string => '伸び 50 まで、不足しない' },
    within: '（36 か月の中で調べた結果）',
  },

  story: {
    title: '解説',
    /** 初めて着いた不足と、足した後に戻ってきた不足 */
    topUp: (short: string): string => `${short} を元手に足して続ける`,
    goOn: (short: string): string => `${short} を足した続きへ`,
  },

  /** 図を選ぶボタンの組の、読み上げの名前 */
  chooseFigure: '大きく見る図',
  gap: {
    title: 'すき間の図',
    ahead: '先も見せる',
    span: '見る範囲',
    months: 'か月',
    tooNarrow: (month: number): string => `いまの ${month} か月目が、入らない。`,
    equity: '元手＋利益',
    cash: '現金',
    gap: 'すき間',
    short: (short: string): string => `${short} 足りない`,
    /** 読み上げの名前 */
    name: (equity: string, cash: string, gap: string, short: string | null): string => `すき間の図。元手＋利益 ${equity} 万円、現金 ${cash} 万円、すき間 ${gap} 万円${short === null ? '' : `。支払いに ${short} 万円足りない`}`,
    now: (gap: string, equity: string, cash: string): string => `すき間 ${gap}（元手＋利益 ${equity} − 現金 ${cash}）。`,
    note: '0 より下は、いま買掛金などをすべて返すとしたら足りない分。実際に支払えない所には ✕ が付く。',
    /** 支払いが翌月末のとき（EXP-01）。入金が翌月末・翌々月末の条件と、当月末の条件 */
    moved: '支払いを待ってもらう分だけ、すき間は小さくなる。その分が取引先へ移るだけで、取引先の入金は 1 か月遅くなる。',
    later: '支払いを待ってもらう分だけ、現金が多く残る。その分、取引先の入金は 1 か月遅くなる。',
  },

  flow: {
    title: '取引の流れ',
    /** 読み上げの名前。数は、まだ入金されていない売上と、まだ払っていない原価 */
    name: (receivables: number, receivable: string, payables: number, payable: string): string => `取引の流れ。まだ入金されていない売上 ${receivables} 件、${receivable} 万円。まだ払っていない原価 ${payables} 件、${payable} 万円`,
    /** 行のボタンの、読み上げの名前 */
    row: (month: string, sales: string): string => `${month}の注文 ${sales} 万円。納品の直後へ`,
    none: '注文が入ると、1 件が 1 行で出る。',
    note: '上の段は代金が入るまで、下の段は原価を払うまで。行を押すと、その納品の直後へ移る。薄い紫の丸が納品、右の端の丸が入金と支払いで、白抜きはまだのもの。',
    advance: '納品の前の丸は、前金。上の段の額は、前金を除いた残り。',
    loan: '借入と返済は、注文につながらないので、ここには出ない。',
  },

  values: {
    title: '値の欄',
    tabs: { tables: '3 つの表', history: '履歴', limit: '結末と上限' },
    thisMonth: 'この月',
    total: '累計',
    sum: '合計',
    /** 損益計算書 */
    profitAndLoss: { title: '損益計算書', about: 'いくらもうけたか', sales: '売上', costOfSales: '売上原価', profit: '利益' },
    /** 貸借対照表 */
    balanceSheet: { title: '貸借対照表', about: 'いま何を持ち、どこから来たか', has: '持っているもの', from: 'どこから来たか', cash: '現金', receivable: '売掛金', payable: '買掛金', advances: '前受金', loan: '借入金', capital: '資本金（元手）', profit: '利益の累計' },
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

  equation: {
    title: '式の欄',
    terms: { cash: '現金', capital: '元手', profit: '利益の累計', receivable: '売掛金', payable: '買掛金', advances: '前受金', loan: '借入金' },
    hints: { cash: '手元のお金', capital: '初めと足した分', profit: '売上 − 原価', receivable: '未入金の売上', payable: '未払いの代金', advances: '納品前の入金', loan: '返すお金' },
    parts: (first: string, added: string): string => `${first}＋足した ${added}`,
  },
};
export type Text = typeof ja;
