/** 中の配列とオブジェクトまで凍結して、同じ値を返す（ENG-03）。凍結済みの所は、中まで凍結してあるとみなして飛ばす */
export function frozen<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const inner of Object.values(value)) frozen(inner);
  }
  return value;
}
