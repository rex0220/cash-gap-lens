import type { Run } from '../../engine';
import { type Ending, endingOf, limitOf } from '../../explain';
import { man, type Text } from '../../text';
import type { Act } from '../hooks/use-player';
import type { Player } from '../model/player';
import { RevealButton, useRevealed } from './RevealButton';

const endingText = (ending: Ending, { outcome: t }: Text): string => (ending.kind === 'short' ? t.short(ending.month, ending.payment, man(ending.short)) : t.enough(man(ending.lowest), ending.months));

interface OutcomeLineProps {
  readonly player: Player;
  readonly act: Act;
  readonly text: Text;
}

/** 結末と、伸びの上限の 1 行（UI-09）。元手を足して続けても、初めの条件での結末のまま。伏せている間は、代わりの文とボタンを出す（UI-19） */
export function OutcomeLine({ player, act, text }: OutcomeLineProps) {
  const { isVeiled, saysEnough, session } = player;
  const { place, hadFocus } = useRevealed<HTMLParagraphElement>(isVeiled);
  return (
    <>
      <p ref={place} tabIndex={-1} data-part="outcome" className={`outcome w-full text-[0.78rem] ${isVeiled ? 'is-veiled' : ''}`}>
        {isVeiled ? (
          <>
            <span>{text.veil.line}</span>
            <RevealButton hadFocus={hadFocus} act={act} text={text} />
          </>
        ) : (
          <Outcome run={session.run} text={text} />
        )}
      </p>
      {/* 足りる会社では、着いても解説の題が替わらないことがあるので、足りることを読み上げに知らせる。足りない会社では、止まった所の題が読まれる（7.3） */}
      <p role="status" data-part="says" className="sr-only">
        {saysEnough ? text.outcome.lead + endingText(endingOf(session.run), text) : ''}
      </p>
    </>
  );
}

function Outcome({ run, text }: { readonly run: Run; readonly text: Text }) {
  const t = text.outcome;
  const ending = endingOf(run);
  const limit = limitOf(run.conditions);
  return (
    <>
      {t.lead}
      <b className={ending.kind === 'short' ? 'text-bad' : 'text-here'}>{endingText(ending, text)}</b>
      {t.between}
      <b className="text-here">{limit.kind === 'limit' ? t.limit.limit(man(limit.growth), limit.isShortAbove) : t.limit[limit.kind]()}</b>
      <span className="text-xs text-muted">{t.within}</span>
    </>
  );
}
