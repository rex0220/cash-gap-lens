import type { ReactNode } from 'react';
import { type CashFlow, type ProfitAndLoss, type Session, statementsAt } from '../../engine';
import { man, type Text } from '../../text';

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
      {title}
      <span className="ml-2 text-[0.72rem] font-normal text-muted">{about}</span>
    </caption>
    {children}
  </table>
);

/** 見出しと額の 1 行。`isSum` は合計 */
const Row = ({ label, amounts, isSum = false }: { readonly label: string; readonly amounts: readonly number[]; readonly isSum?: boolean }) => (
  <tr className={isSum ? 'font-semibold' : ''}>
    <th scope="row">{label}</th>
    {amounts.map((amount, index) => (
      <td key={index}>{man(amount)}</td>
    ))}
  </tr>
);

/** 3 つの表（ACC-03）。いまの記録の後の値 */
export function StatementsTab({ session: { run, position }, text }: { readonly session: Session; readonly text: Text }) {
  const { profitAndLoss, balanceSheet, cashFlow } = statementsAt(run, position);
  const t = text.values;
  const { profitAndLoss: pl, balanceSheet: bs, cashFlow: cf } = t;
  const { assets, liabilities, equity } = balanceSheet;
  /** この月と、累計の 2 列 */
  const profitRow = (key: keyof ProfitAndLoss, isSum = false) => <Row label={pl[key]} amounts={[profitAndLoss.month[key], profitAndLoss.total[key]]} isSum={isSum} />;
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
    <div className="sheets">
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
          <Row label={bs.cash} amounts={[assets.cash]} />
          <Row label={bs.receivable} amounts={[assets.receivable]} />
          <Row label={t.sum} amounts={[assets.total]} isSum />
        </tbody>
        <tbody>
          <tr>
            <th scope="rowgroup" colSpan={2} className="text-muted">
              {bs.from}
            </th>
          </tr>
          <Row label={bs.payable} amounts={[liabilities.payable]} />
          <Row label={bs.advances} amounts={[liabilities.advances]} />
          <Row label={bs.loan} amounts={[liabilities.loan]} />
          <Row label={bs.capital} amounts={[equity.capital]} />
          <Row label={bs.profit} amounts={[equity.profit]} />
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
