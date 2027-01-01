import { Fragment } from 'react';
import { man, type Text } from '../../text';
import type { FlowBar, FlowFigure, FlowRow } from '../model/flow';
import type { FigureSize } from '../model/gap';
import { fillOf } from './Fills';

interface FlowChartProps {
  readonly figure: FlowFigure;
  readonly size: FigureSize;
  readonly text: Text;
}
/** 地の色の縁取り。線の上でも読めるようにする */
const HALO = { strokeWidth: 3, paintOrder: 'stroke', strokeLinejoin: 'round' } as const;

/** 取引の流れ（UI-01・15・25、5.7・6.8・8.8）。計算は、model/flow.ts */
export function FlowChart({ figure: { box, months, rows, now, radius, partSize }, size: { width, height, fontSize, isSmall }, text }: FlowChartProps) {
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
      {rows.map(({ deal, sales, top, height: rowHeight, advance, bars, due, hasSales, hasMonth }) => {
        const middle = top + rowHeight / 2;
        return (
          <g key={deal} data-part="deal" data-deal={deal}>
            <path d={`M0 ${top}H${box.right}`} className="stroke-line" />
            {hasMonth ? (
              <text data-part="row-month" x="2" y={hasSales ? middle - fontSize * 0.2 : Math.max(middle + small, fontSize * 0.92)} className="fill-ink">
                {text.month(deal)}
              </text>
            ) : null}
            {hasSales ? (
              <text data-part="sales" x="2" y={middle + fontSize * 1.1} className="fill-muted">
                {man(sales)}
              </text>
            ) : null}
            {bars.map((bar) => (
              <Bar key={bar.key} bar={bar} radius={radius} small={small} partSize={partSize} />
            ))}
            {due === null ? null : <Due {...due} />}
            {advance === null ? null : <circle data-part="advance" data-done={advance.isDone} cx={advance.x} cy={bars[0]!.y + bars[0]!.height / 2} r={radius} strokeWidth="1.6" className={advance.isDone ? 'fill-advances stroke-ink' : 'fill-panel stroke-advances'} />}
          </g>
        );
      })}
    </svg>
  );
}

/** 遅れる代金の、予定の月の線。納品の丸がすぐ左にあっても隠れないように、丸と棒の後に描いて、地の色で縁取る（P66） */
function Due({ x, top, bottom }: NonNullable<FlowRow['due']>) {
  const line = `M${x} ${top}V${bottom}`;
  return (
    <g data-part="due">
      <path d={line} strokeWidth="4" className="stroke-panel" />
      <path d={line} strokeWidth="2" className="stroke-ink" />
    </g>
  );
}

const OUTLINES: Readonly<Record<FlowBar['key'], string>> = { workInProgress: 'stroke-work', receivable: 'stroke-receivable', payable: 'stroke-payable' };

interface BarProps {
  readonly bar: FlowBar;
  readonly radius: number;
  readonly small: number;
  readonly partSize: number;
}
/** 上か下の段の棒 1 つ。まだの所は点線、終わったものは薄くする */
function Bar({ bar: { key, spans, start, ends, y, height, isDone, text, inside }, radius, small, partSize }: BarProps) {
  const middle = y + height / 2;
  return (
    <g data-part={`bar-${key}`} data-done={isDone}>
      {spans.map((span) => (
        <Fragment key={span.from}>
          {span.isDone ? null : <rect x={span.from} y={y} width={span.to - span.from} height={height} fill="none" strokeDasharray="3 3" className={OUTLINES[key]} />}
          {span.filled === null ? null : <rect data-part="filled" x={span.from} y={y} width={Math.max(1, span.filled - span.from)} height={height} fill={fillOf(key)} opacity={span.isDone ? 0.4 : 1} />}
        </Fragment>
      ))}
      {inside === null ? null : (
        <text data-part="work" x={inside.x} y={middle + small} {...HALO} className="stroke-panel fill-ink">
          {inside.text}
        </text>
      )}
      {start === null ? null : <circle cx={start.x} cy={middle} r={radius * 0.8} strokeWidth="1.4" className={`stroke-equity ${start.isDone ? 'fill-equity' : 'fill-panel'}`} />}
      {ends.map((end) => (
        <Fragment key={end.x}>
          <circle data-part="end" cx={end.x} cy={middle} r={radius} strokeWidth="1.6" className={`stroke-ink ${end.isDone ? 'fill-ink' : 'fill-panel'}`} />
          {end.text === null ? null : (
            <text data-part="cost" x={end.x - radius - 3} y={middle + partSize * 0.35} fontSize={partSize} textAnchor="end" {...HALO} className={`stroke-panel ${end.isDone ? 'fill-muted' : 'fill-ink'}`}>
              {end.text}
            </text>
          )}
        </Fragment>
      ))}
      {text === null ? null : (
        <text data-part="amount" x={ends.at(-1)!.x + 9} y={middle + small} {...HALO} className={`stroke-panel ${isDone ? 'fill-muted' : 'fill-ink'}`}>
          {text}
        </text>
      )}
    </g>
  );
}
