import type { CSSProperties } from 'react';
import type { Range } from '../../engine';

interface SliderProps {
  readonly label: string;
  /** 同じつまみを見分ける名前。作り直した後に、フォーカスを戻すのに使う */
  readonly knob: string;
  readonly range: Range;
  readonly value: number;
  /** 横に書く値。省くと、書かない */
  readonly written?: string;
  /** 読み上げる値 */
  readonly spoken: string;
  /** ▼ を付ける値（伸びの上限） */
  readonly limit?: number | null;
  readonly onSlide: (value: number) => void;
  readonly className?: string;
}

/** スライダー。押す・離すは数えない（AD-18）。値を変えるかどうかは、受け取った側が決める */
export function Slider({ label, knob, range: { min, max, step }, value, written, spoken, limit = null, onSlide, className = '' }: SliderProps) {
  return (
    <label className={`condition ${className}`}>
      <span className="text-xs whitespace-nowrap text-muted">{label}</span>
      <span className="track">
        {limit === null ? null : <span className="limit" data-part="limit" style={{ '--at': (limit - min) / (max - min) } as CSSProperties} />}
        <input type="range" data-knob={knob} min={min} max={max} step={step} value={value} aria-label={label} aria-valuetext={spoken} onChange={({ target }) => onSlide(Number(target.value))} className="w-12 min-w-12 flex-1 accent-accent" />
      </span>
      {/* 読み上げは、つまみの aria-valuetext に任せる */}
      {written === undefined ? null : (
        <span aria-hidden="true" className="min-w-10.5 text-right font-mono text-[0.78rem] font-semibold whitespace-nowrap tabular-nums">
          {written}
        </span>
      )}
    </label>
  );
}
