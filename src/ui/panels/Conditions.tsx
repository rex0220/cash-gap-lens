import { CONDITION_RANGES, type Loan } from '../../engine';
import { limitOf } from '../../explain';
import { man, type Text } from '../../text';
import type { Act } from '../hooks/use-player';
import { change, changeLoan, type ConditionKey, type Player, putLoan } from '../model/player';
import { Segments } from './Button';
import { Slider } from './Slider';

const RATES = new Set<ConditionKey>(['costRate', 'advanceRate']);

interface ConditionsProps {
  readonly player: Player;
  readonly act: Act;
  readonly text: Text;
}

/** 会社の条件（DEF-01）。渡すのは、動かした項目と値だけ（5.4）。`is-more` は、狭い窓では「ほかの操作」を開くまで隠す（layout.css） */
export function Conditions({ player: { session, openings }, act, text }: ConditionsProps) {
  const { conditions } = session.run;
  const { loan } = conditions;
  const limit = limitOf(conditions);
  const t = text.conditions;

  const slider = (key: Extract<ConditionKey, 'growth' | 'capital' | 'costRate' | 'advanceRate'>, className = '') => {
    const written = RATES.has(key) ? `${conditions[key]}%` : man(conditions[key]);
    return <Slider key={`${key}${openings}`} knob={key} label={t[key]} range={CONDITION_RANGES[key]} value={conditions[key]} written={written} spoken={RATES.has(key) ? written : t.money(written)} limit={key === 'growth' && limit.kind === 'limit' ? limit.growth : null} onSlide={(value) => act((p) => change(p, key, value))} className={className} />;
  };
  const lag = (key: 'receiptLag' | 'paymentLag', className: string) => (
    <div className={`condition ${className}`}>
      <span aria-hidden="true" className="text-xs whitespace-nowrap text-muted">
        {t[key]}
      </span>
      <Segments label={t[key]} current={conditions[key]} choices={t.lags.slice(0, CONDITION_RANGES[key].max + 1).map((label, months) => ({ key: months, label }))} onChoose={(months) => act((p) => change(p, key, months))} />
    </div>
  );
  const loanSlider = (key: keyof Loan, value: number) => {
    const written = key === 'amount' ? man(value) : text.month(value);
    return <Slider key={`${key}${openings}`} knob={key} label={t[key]} range={CONDITION_RANGES.loan[key]} value={value} written={written} spoken={key === 'amount' ? t.money(written) : written} onSlide={(next) => act((p) => changeLoan(p, key, next))} className="is-more" />;
  };

  return (
    <div className="conditions">
      {slider('growth')}
      {slider('capital', 'is-more')}
      {slider('costRate', 'is-more')}
      {slider('advanceRate', 'is-more')}
      {lag('receiptLag', 'is-wide')}
      {lag('paymentLag', 'is-more')}
      <div data-part="loan" className="condition is-more">
        <span aria-hidden="true" className="text-xs whitespace-nowrap text-muted">
          {t.loan}
        </span>
        <Segments label={t.loan} current={loan === null ? 'no' : 'yes'} choices={[{ key: 'no', label: t.noLoan }, { key: 'yes', label: t.hasLoan }]} onChoose={(key) => act((p) => putLoan(p, key === 'yes'))} />
      </div>
      {loan === null ? null : (
        <>
          {loanSlider('amount', loan.amount)}
          {loanSlider('borrowMonth', loan.borrowMonth)}
          {loanSlider('repayMonth', loan.repayMonth)}
        </>
      )}
    </div>
  );
}
