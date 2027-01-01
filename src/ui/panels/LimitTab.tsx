import { CONDITION_RANGES, type Run } from '../../engine';
import { endingOf, limitOf, type Needed, neededOf } from '../../explain';
import { man, type Text } from '../../text';
import type { Act } from '../hooks/use-player';
import type { Player } from '../model/player';
import { RevealButton, useRevealed } from './RevealButton';

function neededText(needed: Needed, { values: { needed: t } }: Text): string {
  if (needed.kind === 'enough') return t.enough;
  const exact = needed.exact === needed.capital ? null : man(needed.exact);
  return needed.isSelectable ? t.more(man(needed.capital), exact) : t.tooMuch(man(needed.capital), man(CONDITION_RANGES.capital.max), exact);
}

interface LimitTabProps {
  readonly player: Player;
  readonly act: Act;
  readonly text: Text;
}

/** 結末、要る初めの元手（DEF-04）、伸びの上限（DEF-03）。伏せている間は、代わりの文とボタンを出す（UI-19） */
export function LimitTab({ player: { session, isVeiled }, act, text }: LimitTabProps) {
  const { place, hadFocus } = useRevealed<HTMLDivElement>(isVeiled);
  return (
    <div ref={place} tabIndex={-1} className="flex flex-col items-start gap-1">
      {isVeiled ? (
        <>
          <p>{text.veil.tab}</p>
          <RevealButton hadFocus={hadFocus} act={act} text={text} />
        </>
      ) : (
        <Limits run={session.run} text={text} />
      )}
    </div>
  );
}

function Limits({ run, text }: { readonly run: Run; readonly text: Text }) {
  const t = text.outcome;
  const ending = endingOf(run);
  const limit = limitOf(run.conditions);
  return (
    <>
      <p className="text-xs text-muted">
        {text.unitIs}: {text.unit}
      </p>
      <p>{ending.kind === 'short' ? t.short(ending.month, ending.payment, man(ending.short)) : t.enough(man(ending.lowest), ending.months)}</p>
      <p data-part="needed">{neededText(neededOf(run), text)}</p>
      <p>
        {limit.kind === 'limit' ? t.limit.limit(man(limit.growth), limit.isShortAbove) : t.limit[limit.kind]()}
        {t.within}
      </p>
    </>
  );
}
