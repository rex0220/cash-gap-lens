import type { Run } from '../../engine';
import { endingOf, limitOf } from '../../explain';
import { man, type Text } from '../../text';

/** 結末と、伸びの上限の 1 行。いつも出す（UI-09）。元手を足して続けても、初めの条件での結末のまま */
export function OutcomeLine({ run, text: { outcome: t } }: { readonly run: Run; readonly text: Text }) {
  const ending = endingOf(run);
  const limit = limitOf(run.conditions);
  return (
    <p data-part="outcome" className="w-full text-[0.78rem]">
      {t.lead}
      <b className={ending.kind === 'short' ? 'text-bad' : 'text-here'}>{ending.kind === 'short' ? t.short(ending.month, ending.payment, man(ending.short)) : t.enough(man(ending.lowest), ending.months)}</b>
      {t.between}
      <b className="text-here">{limit.kind === 'limit' ? t.limit.limit(man(limit.growth), limit.isShortAbove) : t.limit[limit.kind]()}</b>
      <span className="text-xs text-muted">{t.within}</span>
    </p>
  );
}
