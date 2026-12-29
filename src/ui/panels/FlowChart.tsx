import { man, type Text } from '../../text';
import type { FlowBar, FlowFigure } from '../model/flow';
import type { FigureSize } from '../model/gap';
import { fillOf } from './Fills';

interface FlowChartProps {
  readonly figure: FlowFigure;
  readonly size: FigureSize;
  readonly text: Text;
}
/** 地の色の縁取り。線の上でも読めるようにする */
const HALO = { strokeWidth: 3, paintOrder: 'stroke', strokeLinejoin: 'round' } as const;

/** 取引の流れ（UI-01、5.7）。計算は、model/flow.ts */
export function FlowChart({ figure: { box, months, rows, now, radius }, size: { width, height, fontSize, isSmall }, text }: FlowChartProps) {
  const small = fontSize * 0.35; // 文字の中心を、線の高さに合わせる分
  return (
    <svg width={width} height={height} fontSize={fontSize} aria-hidden="true" className="absolute inset-0">
      {months.map(({ month, line, x, isNow, label }) => (
        <g key={month}>
          <path d={`M${line} ${box.top}V${box.bottom}`} className="stroke-line" />
          {label === null ? null : (
            <text data-part="month" x={x} y={isSmall ? height - 3 : fontSize} textAnchor="middle" className={isNow ? 'fill-here' : 'fill-muted'}>
              {label === 'full' ? text.month(month) : month}
            </text>
          )}
        </g>
      ))}
      {isSmall ? null : (
        <text data-part="unit" x="2" y={fontSize} className="fill-muted">
          {text.unit}
        </text>
      )}
      <path data-part="now" d={`M${now} ${box.top}V${box.bottom}`} strokeWidth="1.6" className="stroke-here" />
      {rows.map(({ deal, sales, top, height: rowHeight, advance, bars, hasSales }) => {
        const middle = top + rowHeight / 2;
        return (
          <g key={deal} data-part="deal" data-deal={deal}>
            <path d={`M0 ${top}H${box.right}`} className="stroke-line" />
            <text x="2" y={hasSales ? middle - fontSize * 0.2 : middle + small} className="fill-ink">
              {text.month(deal)}
            </text>
            {hasSales ? (
              <text data-part="sales" x="2" y={middle + fontSize * 1.1} className="fill-muted">
                {man(sales)}
              </text>
            ) : null}
            {bars.map((bar) => (
              <Bar key={bar.key} bar={bar} radius={radius} small={small} />
            ))}
            {advance === null ? null : <circle data-part="advance" data-done={advance.isDone} cx={advance.x} cy={bars[0]!.y + bars[0]!.height / 2} r={radius} strokeWidth="1.6" className={advance.isDone ? 'fill-advances stroke-ink' : 'fill-panel stroke-advances'} />}
          </g>
        );
      })}
    </svg>
  );
}

/** 納品から、入金か支払いまでの棒。まだの所は点線、終わったものは薄くする */
function Bar({ bar: { key, from, to, filled, y, height, isDone, text }, radius, small }: { readonly bar: FlowBar; readonly radius: number; readonly small: number }) {
  const middle = y + height / 2;
  return (
    <g data-part={`bar-${key}`} data-done={isDone}>
      {isDone ? null : <rect x={from} y={y} width={to - from} height={height} fill="none" strokeDasharray="3 3" className={key === 'receivable' ? 'stroke-receivable' : 'stroke-payable'} />}
      {filled === null ? null : <rect data-part="filled" x={from} y={y} width={Math.max(1, filled - from)} height={height} fill={fillOf(key)} opacity={isDone ? 0.4 : 1} />}
      <circle cx={from} cy={middle} r={radius * 0.8} strokeWidth="1.4" className={`stroke-equity ${filled === null ? 'fill-panel' : 'fill-equity'}`} />
      <circle data-part="end" cx={to} cy={middle} r={radius} strokeWidth="1.6" className={`stroke-ink ${isDone ? 'fill-ink' : 'fill-panel'}`} />
      {text === null ? null : (
        <text data-part="amount" x={to + 9} y={middle + small} {...HALO} className={`stroke-panel ${isDone ? 'fill-muted' : 'fill-ink'}`}>
          {text}
        </text>
      )}
    </g>
  );
}
