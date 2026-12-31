import { CONDITION_RANGES, type Run } from '../../engine';
import { endingOf, limitOf, type Needed, neededOf } from '../../explain';
import { man, type Text } from '../../text';

function neededText(needed: Needed, { values: { needed: t } }: Text): string {
  if (needed.kind === 'enough') return t.enough;
  const exact = needed.exact === needed.capital ? null : man(needed.exact);
  return needed.isSelectable ? t.more(man(needed.capital), exact) : t.tooMuch(man(needed.capital), man(CONDITION_RANGES.capital.max), exact);
}

/** 結末、要る初めの元手（DEF-04）、伸びの上限（DEF-03） */
export function LimitTab({ run, text }: { readonly run: Run; readonly text: Text }) {
  const t = text.outcome;
  const ending = endingOf(run);
  const limit = limitOf(run.conditions);
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs text-muted">
        {text.unitIs}: {text.unit}
      </p>
      <p>{ending.kind === 'short' ? t.short(ending.month, ending.payment, man(ending.short)) : t.enough(man(ending.lowest), ending.months)}</p>
      <p data-part="needed">{neededText(neededOf(run), text)}</p>
      <p>
        {limit.kind === 'limit' ? t.limit.limit(man(limit.growth), limit.isShortAbove) : t.limit[limit.kind]()}
        {t.within}
      </p>
    </div>
  );
}
