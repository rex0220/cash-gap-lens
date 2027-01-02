import type { ReactNode } from 'react';
import { type CashFlow, type ProfitAndLoss, type Session, statementsAt } from '../../engine';
import { man, type Text } from '../../text';
import type { TermKey } from '../model/equation';

interface SheetProps {
  readonly title: string;
  /** 何の表かを、短く書く（GEN-05） */
  readonly about: string;
  readonly className?: string;
  readonly children: ReactNode;
}
const Sheet = ({ title, about, className = '', children }: SheetProps) => (
  <table className={`sheet ${className}`}>
    <caption className="text-left text-[0.78rem] font-semibold">
      {title} <span className="ml-1 text-[0.72rem] font-normal text-muted">{about}</span>
    </caption>
    {children}
  </table>
);

interface RowProps {
  readonly label: string;
  /** 科目の、短い説明（GEN-05） */
  readonly hint?: string;
  readonly amounts: readonly number[];
  readonly isSum?: boolean;
}
/** 見出しと額の 1 行。`isSum` は合計 */
const Row = ({ label, hint, amounts, isSum = false }: RowProps) => (
  <tr className={isSum ? 'font-semibold' : ''}>
    <th scope="row">
      {label}
      {hint === undefined ? null : (
        <>
          {' '}
          <span className="ml-0.5 text-[0.9em] text-muted">{hint}</span>
        </>
      )}
    </th>
    {amounts.map((amount, index) => (
      <td key={index}>{man(amount)}</td>
    ))}
  </tr>
);

/** 3 つの表（ACC-03）。いまの記録の後の値。`isWorkShown` は、仕掛品の行を出すか（AD-27） */
export function StatementsTab({ session: { run, position }, isWorkShown, text }: { readonly session: Session; readonly isWorkShown: boolean; readonly text: Text }) {
  const { profitAndLoss, balanceSheet, cashFlow } = statementsAt(run, position);
  const t = text.values;
  const { profitAndLoss: pl, balanceSheet: bs, cashFlow: cf } = t;
  const { assets, liabilities, equity } = balanceSheet;
  /** この月と、累計の 2 列 */
  const profitRow = (key: keyof ProfitAndLoss, isSum = false) => <Row label={pl[key]} amounts={[profitAndLoss.month[key], profitAndLoss.total[key]]} isSum={isSum} />;
  /** 貸借対照表の科目。説明は、式の欄と同じ。初めの画面では、式の欄に「前」の額が出て、説明が見えないので、ここに、いつも書く（5.8） */
  const accountRow = (key: TermKey, amount: number) => <Row label={bs[key]} hint={text.equation.hints[key]} amounts={[amount]} />;
  const cashRow = (label: string, of: (flow: CashFlow) => number, isSum = false) => <Row label={label} amounts={[of(cashFlow.month), of(cashFlow.total)]} isSum={isSum} />;
  const periods = (
    <thead>
      <tr>
        <th scope="col">{text.unit}</th>
        <th scope="col">{t.thisMonth}</th>
        <th scope="col">{t.total}</th>
      </tr>
    </thead>
  );
  return (
    // 言語が替わったら、作り直す。WebKit（Safari）では、文を書き換えただけだと、列の幅が前の言語のまま残り、英語の単位がはみ出す（設計書 8.8 の P71）
    <div key={text.unit} className="sheets">
      <Sheet title={pl.title} about={pl.about}>
        {periods}
        <tbody>
          {profitRow('sales')}
          {profitRow('costOfSales')}
          {profitRow('profit', true)}
        </tbody>
      </Sheet>
      <Sheet title={bs.title} about={bs.about} className="row-span-2">
        <thead>
          <tr>
            <th scope="col">{bs.has}</th>
            <th scope="col">{text.unit}</th>
          </tr>
        </thead>
        <tbody>
          {accountRow('cash', assets.cash)}
          {accountRow('receivable', assets.receivable)}
          {isWorkShown ? accountRow('workInProgress', assets.workInProgress) : null}
          <Row label={t.sum} amounts={[assets.total]} isSum />
        </tbody>
        <tbody>
          <tr>
            <th scope="rowgroup" colSpan={2} className="text-muted">
              {bs.from}
            </th>
          </tr>
          {accountRow('payable', liabilities.payable)}
          {accountRow('advances', liabilities.advances)}
          {accountRow('loan', liabilities.loan)}
          {accountRow('capital', equity.capital)}
          {accountRow('profit', equity.profit)}
          <Row label={t.sum} amounts={[liabilities.total + equity.total]} isSum />
        </tbody>
      </Sheet>
      <Sheet title={cf.title} about={cf.about}>
        {periods}
        <tbody>
          {cashRow(cf.opening, (flow) => flow.opening)}
          {cashRow(cf.advances, (flow) => flow.operating.advances)}
          {cashRow(cf.receipts, (flow) => flow.operating.receipts)}
          {cashRow(cf.costPayments, (flow) => flow.operating.costPayments)}
          {cashRow(cf.operating, (flow) => flow.operating.total, true)}
          {cashRow(cf.capital, (flow) => flow.financing.capital)}
          {cashRow(cf.borrowed, (flow) => flow.financing.borrowed)}
          {cashRow(cf.repaid, (flow) => flow.financing.repaid)}
          {cashRow(cf.financing, (flow) => flow.financing.total, true)}
          {cashRow(cf.closing, (flow) => flow.closing, true)}
        </tbody>
      </Sheet>
    </div>
  );
}
