import type { Text } from '../../text';
import { type Band, DIAMOND, type Earlier, type FigureSize, FILLS, type GapFigure, isReducing, type Label, type Level, RING, type ShortageMark, type Split } from '../model/gap';
import { fillOf } from './Fills';

const lineOf = (levels: readonly Level[]): string => levels.map(({ from, to, y }, index) => `${index === 0 ? 'M' : 'L'}${from} ${y}H${to}`).join('');
const areaOf = (bands: readonly Band[]): string => bands.filter(({ upper, lower }) => upper !== lower).map(({ from, to, upper, lower }) => `M${from} ${upper}H${to}V${lower}H${from}Z`).join('');

/** 不足。0 から下への棒と、現金の高さの ✕ */
function Shortage({ mark: { position, x, y, bar, arm, when } }: { readonly mark: ShortageMark }) {
  return (
    <g data-part="shortage" data-position={position} data-when={when} className="stroke-bad" fill="none">
      <path d={`M${x} ${bar.from}V${bar.to}`} strokeWidth="5" />
      <path data-part="cross" d={`M${x - arm} ${y - arm}l${2 * arm} ${2 * arm}m0 ${-2 * arm}l${-2 * arm} ${2 * arm}`} strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

/** 「前」の 2 本の線。点線で、塗らない（UI-05） */
function EarlierLines({ earlier: { lines, ahead }, isSmall }: { readonly earlier: Earlier; readonly isSmall: boolean }) {
  const pair = (part: string, { equity, cash }: Earlier['lines'], strokeWidth: number, opacity: number) => (
    <g data-part={part} fill="none" strokeWidth={strokeWidth} opacity={opacity} strokeDasharray="5 3.5">
      <path d={lineOf(equity)} className="stroke-equity" />
      <path d={lineOf(cash)} className="stroke-ink" />
    </g>
  );
  return (
    <>
      {pair('before-ahead', ahead, 1.2, 0.45)}
      {pair('before', lines, isSmall ? 1.3 : 1.8, 0.85)}
    </>
  );
}
/** 「前」の不足。丸で囲んだ ✕。元の場所から離して置いたら、点線でつなぐ */
function BeforeShortage({ ring: { x, from, y, top, isFaint } }: { readonly ring: NonNullable<Earlier['ring']> }) {
  const arm = 4.5;
  const ends = [from, y, ...(top === null ? [] : [top])];
  return (
    <g data-part="before-shortage" fill="none" opacity={isFaint ? 0.5 : 1} className="stroke-bad">
      <path d={`M${x} ${Math.min(...ends)}V${Math.max(...ends)}`} strokeDasharray="2 3" />
      <circle cx={x} cy={y} r={RING} strokeWidth="1.5" className="fill-panel" />
      <path d={`M${x - arm} ${y - arm}l${2 * arm} ${2 * arm}m0 ${-2 * arm}l${-2 * arm} ${2 * arm}`} strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}
/** 分かれ目の ◇。現金は中を塗り、利益は中を抜く。押すボタンは、図に重ねて置く（FigurePanel） */
const Diamond = ({ split: { what, x, y } }: { readonly split: Split }) => (
  <path data-part={`split-${what}`} d={`M${x} ${y - DIAMOND}l${DIAMOND} ${DIAMOND}l${-DIAMOND} ${DIAMOND}l${-DIAMOND} ${-DIAMOND}z`} strokeWidth="2" className={what === 'cash' ? 'fill-ink stroke-panel' : 'fill-panel stroke-equity'} />
);

const TONES: Readonly<Record<Label['key'], string>> = { equity: 'fill-ink', cash: 'fill-ink font-bold', gap: 'fill-muted', short: 'fill-ink font-bold', stopped: 'fill-muted' };
/** 地の色の縁取りを付け、線の上でも読めるようにする */
const HALO = { strokeWidth: 4, paintOrder: 'stroke', strokeLinejoin: 'round' } as const;

interface GapChartProps {
  readonly figure: GapFigure;
  readonly size: FigureSize;
  readonly text: Text;
}

/** すき間の図（UI-02・05・08）。計算は、model/gap.ts */
export function GapChart({ figure, size: { width, height, fontSize, isSmall }, text }: GapChartProps) {
  const { box, ticks, monthLines, months, zero, fills, lines, ahead, earlier, splits, shortages, topUps, now, veil, labels, arrow, unit } = figure;
  const small = fontSize * 0.35; // 文字の中心を、線の高さに合わせる分
  return (
    <svg width={width} height={height} fontSize={fontSize} aria-hidden="true" className="absolute inset-0">
      {ticks.map(({ value, y, text: written }) => (
        <g key={value}>
          {value === 0 ? null : <path d={`M${box.left} ${y}H${box.right}`} className="stroke-line" />}
          {written === null ? null : (
            <text data-part="tick" x={box.left - 5} y={y + small} textAnchor="end" className="fill-muted">
              {written}
            </text>
          )}
        </g>
      ))}
      <path d={monthLines.map((x) => `M${x} ${box.top}V${box.bottom}`).join('')} opacity="0.55" className="stroke-line" />
      {months.map(({ month, x, isNow }) => (
        <text key={month} data-part="month" x={x} y={unit.y} textAnchor="middle" className={isNow ? 'fill-here' : 'fill-muted'}>
          {month}
        </text>
      ))}

      {/* 売掛金と作りかけの塗りの上に、残りの 3 つを積む。下の模様が透けないように、地の色を先に置く */}
      {FILLS.map((key) => (
        <g key={key} data-part={key}>
          {isReducing(key) ? null : <path d={areaOf(fills[key])} className="fill-panel" />}
          <path d={areaOf(fills[key])} fill={fillOf(key)} />
        </g>
      ))}
      <path d={`M${box.left} ${zero}H${box.right}`} strokeWidth="1.5" className="stroke-muted" />

      <g data-part="ahead" fill="none" strokeWidth="1.6" opacity="0.6">
        <path d={lineOf(ahead.equity)} className="stroke-equity" />
        <path d={lineOf(ahead.cash)} className="stroke-ink" />
      </g>
      {earlier === null ? null : <EarlierLines earlier={earlier} isSmall={isSmall} />}
      {/* 2 本の線が重なる所では、太い現金の線を上に描く */}
      <path data-part="equity" d={lineOf(lines.equity)} fill="none" strokeWidth="2" className="stroke-equity" />
      <path data-part="cash" d={lineOf(lines.cash)} fill="none" strokeWidth={isSmall ? 2 : 3} className="stroke-ink" />

      {splits.map((split) => (
        <Diamond key={split.what} split={split} />
      ))}
      {topUps.map(({ x, from, to }) => (
        <g key={x} data-part="top-up">
          <path d={`M${x} ${from}V${to}`} strokeWidth="4" className="stroke-here" />
          <path d={`M${x} ${to - 9}l5 7h-10z`} className="fill-here" />
        </g>
      ))}
      {shortages.map((mark) => (mark.when === 'now' ? null : <Shortage key={mark.position} mark={mark} />))}

      {veil === null ? null : <rect data-part="veil" x={veil.from} y="0" width={veil.to - veil.from} height={box.bottom} opacity="0.62" className="fill-panel" />}
      <rect data-part="now" x={now.from} y={box.top} width={now.to - now.from} height={box.bottom - box.top} opacity="0.16" className="fill-here" />
      <path d={`M${now.at} ${box.top}V${box.bottom}`} strokeWidth="1.2" className="stroke-here" />
      {shortages.map((mark) => (mark.when === 'now' ? <Shortage key={mark.position} mark={mark} /> : null))}
      {earlier === null || earlier.ring === null ? null : <BeforeShortage ring={earlier.ring} />}

      {isSmall ? null : (
        <text data-part="unit" x={unit.x} y={unit.y} fontSize={unit.fontSize} className="fill-muted">
          {text.unit}
        </text>
      )}
      {arrow === null ? null : <path d={`M${arrow.x} ${arrow.from}V${arrow.to}m-3-5l3 5l3-5M${arrow.x - 3} ${arrow.from + 5}l3-5l3 5`} fill="none" strokeWidth="1.2" className="stroke-muted" />}
      {labels.map(({ key, x, y, anchor, text: written }) => (
        <text key={key} data-part={`label-${key}`} x={x} y={y} textAnchor={anchor} {...HALO} className={`stroke-panel ${TONES[key]}`}>
          {written}
        </text>
      ))}
    </svg>
  );
}
