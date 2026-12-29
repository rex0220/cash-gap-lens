import { gapOf, type Session } from '../../engine';
import { SPANS, type View } from '../../share/view';
import { man, type Text } from '../../text';
import { useSize } from '../hooks/use-size';
import { spanFor } from '../model/gap';
import { recordOf } from '../model/player';
import { Button, Segments } from './Button';
import { GapChart } from './GapChart';
import { Panel } from './Panel';

interface GapPanelProps {
  readonly session: Session;
  readonly view: View;
  readonly onView: (change: Partial<View>) => void;
  readonly text: Text;
}

/** すき間の図の欄。「先も見せる」と範囲、図、図の下の説明 */
export function GapPanel({ session, view, onView, text }: GapPanelProps) {
  const [size, measure] = useSize();
  const t = text.gap;
  const { month, state, shortage } = recordOf(session);
  const { paymentLag, receiptLag } = session.run.conditions;
  const [equity, cash, gap] = [gapOf(state)].flatMap((each) => [each.capitalAndProfit, each.cash, each.gap].map(man)) as [string, string, string];
  const tools = (
    <div className="ml-auto flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-1">
      <Button isOn={view.isAhead} onClick={() => onView({ isAhead: !view.isAhead })}>
        {t.ahead}
      </Button>
      <Segments label={`${t.span}（${t.months}）`} current={spanFor(view.span, month)} choices={SPANS.map((key) => ({ key, label: String(key), why: key < month ? t.tooNarrow(month) : undefined }))} onChoose={(span) => onView({ span })} />
      <span aria-hidden="true" className="text-xs text-muted">
        {t.months}
      </span>
    </div>
  );
  return (
    <Panel title={t.title} area="figure" tools={tools}>
      <div ref={measure} role="img" aria-label={t.name(equity, cash, gap, shortage && man(shortage.short))} className="stage relative min-h-0 flex-1 overflow-hidden">
        {size === null || size.width === 0 || size.height === 0 ? null : <GapChart session={session} view={view} size={size} text={text} />}
      </div>
      <p className="figure-note scroll-pane text-[0.72rem] leading-[1.35] text-muted">
        {paymentLag === 0 ? null : (
          <>
            <b className="font-semibold text-ink">{receiptLag === 0 ? t.later : t.moved}</b>
            <br />
          </>
        )}
        {t.now(gap, equity, cash)}
        {t.note}
      </p>
    </Panel>
  );
}
