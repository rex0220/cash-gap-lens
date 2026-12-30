import { useEffect, useState } from 'react';
import { gazeAt, type GazeScene } from '../model/gaze';
import type { Speed } from '../model/player';

/** 「眺める」の、いまの場面（設計書 5.11）。使っている間だけ、1 秒に speed 回進む。ページが隠れたら止め、また見えたら、続きから動かす */
export function useGaze(speed: Speed): GazeScene {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const follow = (): void => {
      clearInterval(timer);
      timer = document.visibilityState === 'hidden' ? undefined : setInterval(() => setCount((now) => now + 1), 1000 / speed);
    };
    follow();
    document.addEventListener('visibilitychange', follow);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', follow);
    };
  }, [speed]);
  return gazeAt(count);
}
