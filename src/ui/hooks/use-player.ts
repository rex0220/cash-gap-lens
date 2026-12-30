import { useEffect, useReducer } from 'react';
import type { Shared } from '../../share/url';
import { createPlayer, pause, type Player, tick } from '../model/player';
import { useLeave } from './use-leave';

/** 操作を 1 つ行う。渡すのは、いまの状態から新しい状態を作る関数で、2 回呼ばれても同じ結果になるもの */
export type Act = (operate: (player: Player) => Player) => void;

/** 再生の状態と、時計。描き替えるのは、記録が替わるときだけ（AD-20）。first は、ページを開いたときのもの。後で替えても、開き直さない */
export function usePlayer(first: Shared): readonly [player: Player, act: Act] {
  const [player, act] = useReducer((now: Player, operate: (player: Player) => Player) => operate(now), first, createPlayer);
  const { isRunning, speed } = player;
  // 動き始めたときと、動いている間に速さを替えたときに、待ちを数え直す（5.4）
  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = setInterval(() => act(tick), 1000 / speed);
    return () => clearInterval(timer);
  }, [isRunning, speed]);
  useLeave(() => act(pause));
  return [player, act];
}
