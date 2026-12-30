import { useCallback, useEffect, useRef, useState } from 'react';

/** さわらないと消えるまでの時間（ミリ秒） */
const LINGER = 3000;

/** さわってから、しばらくの間だけ真になる。wake は、さわったときに呼ぶ（設計書 5.11） */
export function useAwake(): readonly [isAwake: boolean, wake: () => void] {
  const [isAwake, setIsAwake] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wake = useCallback(() => {
    clearTimeout(timer.current);
    setIsAwake(true);
    timer.current = setTimeout(() => setIsAwake(false), LINGER);
  }, []);
  useEffect(() => {
    wake();
    return () => clearTimeout(timer.current);
  }, [wake]);
  return [isAwake, wake];
}
