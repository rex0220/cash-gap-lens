import type { Ref } from 'react';
import type { Text } from '../../text';
import type { Act } from '../hooks/use-player';
import { type Player, step, stepBack, whyNotStep } from '../model/player';
import { Button } from './Button';

/** 進めないわけの文。進めるなら `undefined` */
export function whyStuck(player: Player, { controls: { why } }: Text): string | undefined {
  const stuck = whyNotStep(player);
  return stuck === null ? undefined : why[stuck === 'at-end' ? 'atEnd' : 'needsTopUp'];
}

interface StepButtonsProps {
  /** `Step` のほう */
  readonly ref: Ref<HTMLButtonElement>;
  /** 「◀ Step Back」を「◀」だけにする。読み上げの名前は、変えない */
  readonly isShort?: boolean;
  readonly player: Player;
  readonly act: Act;
  readonly text: Text;
}

/** `Step Back` と `Step`。操作の欄と、狭い窓の解説の欄（UI-22）の 2 か所にあり、働きも、押せないわけも同じ */
export function StepButtons({ ref, isShort = false, player, act, text }: StepButtonsProps) {
  const t = text.controls;
  return (
    <>
      <Button name={isShort ? t.stepBack : undefined} why={player.session.position === 0 ? t.why.atStart : undefined} onClick={() => act(stepBack)}>
        {isShort ? '◀' : t.stepBack}
      </Button>
      <Button ref={ref} why={whyStuck(player, text)} onClick={() => act(step)}>
        {t.step}
      </Button>
    </>
  );
}
