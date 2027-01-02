import { type MouseEvent, useRef } from 'react';
import type { GrowthLimit } from '../../engine';
import type { Ending } from '../../explain';
import { man, signedMan, type Text } from '../../text';
import type { Act } from '../hooks/use-player';
import { hasWork, shownOf } from '../model/equation';
import { compare, comparedWith, keepBefore, type Player, recordOf, toDivergence } from '../model/player';
import { MEASURES, ROWS, versusAt, writtenDivergence } from '../model/versus';
import { Button } from './Button';

interface VersusTabProps {
  readonly player: Player;
  readonly act: Act;
  readonly text: Text;
}

/** 「比べる」の欄（UI-05、CMP-01〜06、設計書 5.9）。比べていなければ、「前」の数と分かれ目は出さない */
export function VersusTab({ player, act, text }: VersusTabProps) {
  const t = text.versus;
  const keep = useRef<HTMLButtonElement>(null);
  /** 押すと、このボタンは消える。フォーカスがあれば、隣へ移しておく（5.14） */
  const turnOn = ({ currentTarget }: MouseEvent<HTMLButtonElement>): void => {
    if (document.activeElement === currentTarget) keep.current?.focus({ preventScroll: true });
    act((p) => compare(p, true));
  };
  const isOff = player.session.before !== null && !player.isComparing;
  return (
    <div className="flex flex-col items-start gap-1">
      {comparedWith(player) === null ? <p>{isOff ? t.off : t.noBefore}</p> : <Compared player={player} act={act} text={text} />}
      <div className="flex flex-wrap gap-1.5">
        {isOff ? <Button tone="long" onClick={turnOn}>{t.turnOn}</Button> : null}
        <Button ref={keep} tone="long" onClick={() => act(keepBefore)}>
          {t.keep}
        </Button>
      </div>
    </div>
  );
}

function Compared({ player, act, text }: VersusTabProps) {
  const t = text.versus;
  const { session, isVeiled } = player;
  const before = comparedWith(player)!;
  const { rows, endings, limits, divergences, crossing, isCut, stoppedAt } = versusAt(session, before);
  const { topUps } = recordOf(session).state;
  const lowest = (ending: Ending): string => (ending.kind === 'short' ? t.short(man(ending.short)) : man(ending.lowest));
  const limit = (each: GrowthLimit): string => (each.kind === 'limit' ? man(each.growth) : t.limits[each.kind]);
  return (
    <>
      {/* 表の下では、低い窓で、送らないと読めない（設計書 6.8）。先の月のことなので、伏せている間は出さない（UI-19） */}
      {crossing === null || isVeiled ? null : <p data-part="crossing">{crossing === 'none' ? t.noCrossing(isCut) : t.crossing(crossing.month, crossing.since, crossing.first, man(crossing.before), man(crossing.after))}</p>}
      <table aria-label={t.name} className="sheet is-stacked versus">
        <thead>
          <tr>
            <th scope="col">{text.unit}</th>
            <th scope="col">{t.before}</th>
            <th scope="col">{t.after}</th>
            <th scope="col">{t.difference}</th>
          </tr>
        </thead>
        <tbody>
          {shownOf(ROWS, hasWork(session.run, before)).map((key) => (
            <tr key={key}>
              <th scope="row">{t.rows[key]}</th>
              <td>{man(rows[key].before)}</td>
              <td>{man(rows[key].after)}</td>
              <td>{signedMan(rows[key].after - rows[key].before)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">{t.lowest}</th>
            <td>{lowest(endings.before)}</td>
            <td>{isVeiled ? text.veil.cell : lowest(endings.after)}</td>
            <td />
          </tr>
          <tr>
            <th scope="row">{t.limit}</th>
            <td>{limit(limits.before)}</td>
            <td>{isVeiled ? text.veil.cell : limit(limits.after)}</td>
            <td />
          </tr>
        </tbody>
      </table>
      {stoppedAt === null ? null : <p>{t.stoppedAt(stoppedAt.month, stoppedAt.payment)}</p>}
      {topUps === 0 ? null : <p>{t.topUps(man(topUps))}</p>}
      {MEASURES.map((what) => {
        const divergence = divergences[what];
        return divergence === null ? (
          <p key={what}>{isVeiled && before.firstShortage === null ? text.veil.noSplit[what] : t.noSplit[what](isCut)}</p>
        ) : (
          <p key={what} data-part={`to-split-${what}`} className="flex flex-wrap items-center gap-x-2">
            <Button tone="long" onClick={() => act((p) => toDivergence(p, what))}>{t.toSplit[what]}</Button>
            <span>{writtenDivergence(divergence, text)}</span>
          </p>
        );
      })}
    </>
  );
}
