import { CONDITION_RANGES, type Loan } from '../../engine';
import { limitOf } from '../../explain';
import { man, type Text } from '../../text';
import type { Act } from '../hooks/use-player';
import { change, changeLoan, type ConditionKey, type Player, putLoan } from '../model/player';
import { Segments } from './Button';
import { Slider } from './Slider';

type SliderKey = Extract<ConditionKey, 'growth' | 'capital' | 'costRate' | 'advanceRate' | 'developmentMonths'>;

interface ConditionsProps {
  readonly player: Player;
  readonly act: Act;
  readonly text: Text;
}

/** 会社の条件（DEF-01）。渡すのは、動かした項目と値だけ（5.4）。`is-more` は、狭い窓では「ほかの操作」を開くまで隠す（layout.css） */
export function Conditions({ player: { session, openings, isVeiled }, act, text }: ConditionsProps) {
  const { conditions } = session.run;
  const { loan } = conditions;
  const limit = limitOf(conditions);
  const t = text.conditions;

  const slider = (key: SliderKey, className = '') => {
    const value = conditions[key];
    const isMoney = key === 'growth' || key === 'capital';
    const written = isMoney ? man(value) : key === 'developmentMonths' ? t.months(value) : `${value}%`;
    return <Slider key={`${key}${openings}`} knob={key} label={t[key]} range={CONDITION_RANGES[key]} value={value} written={written} spoken={isMoney ? t.money(written) : written} limit={key === 'growth' && !isVeiled && limit.kind === 'limit' ? limit.growth : null} onSlide={(next) => act((p) => change(p, key, next))} className={className} />;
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
      {slider('developmentMonths', 'is-more')}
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
