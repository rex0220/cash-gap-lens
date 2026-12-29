import { gapOf, type Session } from '../../engine';
import { type FigureKey, FIGURES, SPANS, type View } from '../../share/view';
import { man, type Text } from '../../text';
import { chartTextOf, useSize } from '../hooks/use-size';
import type { Act } from '../hooks/use-player';
import { flowFigure } from '../model/flow';
import { spanFor } from '../model/gap';
import { recordOf, seek } from '../model/player';
import { Button, Segments } from './Button';
import { FlowChart } from './FlowChart';
import { GapChart } from './GapChart';
import { Panel } from './Panel';

interface FiguresProps {
  readonly session: Session;
  readonly act: Act;
  readonly view: View;
  readonly text: Text;
}
interface FigurePanelProps extends FiguresProps {
  readonly onView: (change: Partial<View>) => void;
}

/** 大きい図の欄。図を選ぶボタン、見え方、図、図の下の説明（5.5） */
export function FigurePanel({ onView, ...props }: FigurePanelProps) {
  const { session, view, text } = props;
  const { figure } = view;
  return (
    <Panel
      title={text[figure].title}
      isTitleHidden
      area="figure"
      tools={
        <>
          <Segments label={text.chooseFigure} current={figure} choices={FIGURES.map((key) => ({ key, label: text[key].title }))} onChoose={(key) => onView({ figure: key })} />
          {figure === 'gap' ? <GapTools month={recordOf(session).month} view={view} onView={onView} text={text} /> : null}
        </>
      }
    >
      <Figure {...props} figure={figure} isSmall={false} />
      <p className="figure-note scroll-pane text-[0.72rem] leading-[1.35] text-muted">
        <Note session={session} figure={figure} text={text} />
      </p>
    </Panel>
  );
}

/** 選んでいないほうの図。広い窓だけに出る（layout.css） */
export function MiniFigure(props: FiguresProps) {
  const { view, text } = props;
  const figure = view.figure === 'gap' ? 'flow' : 'gap';
  // 数を書くのは、取引の流れだけ
  const unit = (
    <span data-part="unit" className="ml-auto text-[0.72rem] leading-4.5 text-muted">
      {text.unitIs}: {text.unit}
    </span>
  );
  return (
    <Panel title={text[figure].title} area="mini" tools={figure === 'flow' ? unit : null}>
      <Figure {...props} figure={figure} isSmall />
    </Panel>
  );
}

/** 「先も見せる」と、見る範囲。すき間の図だけにある */
function GapTools({ month, view, onView, text: { gap: t } }: Pick<FigurePanelProps, 'view' | 'onView' | 'text'> & { readonly month: number }) {
  return (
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
}

/** 図 1 つ。大きさを測って描く。取引の流れでは、行のボタンを上に重ねる */
function Figure({ figure, session, act, view, isSmall, text }: FiguresProps & { readonly figure: FigureKey; readonly isSmall: boolean }) {
  const [measured, measure] = useSize();
  const { state, shortage } = recordOf(session);
  const { receivables, payables, balances } = state;
  const { capitalAndProfit, cash, gap } = gapOf(state);
  // 出していない図（狭い窓の、小さい図）は、大きさが 0 になる
  const size = measured === null || measured.width === 0 || measured.height === 0 ? null : { width: measured.width, height: measured.height, fontSize: chartTextOf(measured, isSmall), isSmall };
  const flow = figure === 'flow' && size !== null ? flowFigure(session, size, text.month) : null;
  const name =
    figure === 'gap'
      ? text.gap.name(man(capitalAndProfit), man(cash), man(gap), shortage && man(shortage.short))
      : text.flow.name(receivables.length, man(balances.receivable), payables.length, man(balances.payable));
  return (
    <div ref={measure} className="stage relative min-h-0 flex-1 overflow-hidden">
      {/* 読み上げでは、図の中身は 1 つの名前になるので、ボタンは外に置く */}
      <div role="img" aria-label={name} className="absolute inset-0">
        {figure === 'gap' && size !== null ? <GapChart session={session} view={view} size={size} text={text} /> : null}
        {flow !== null && size !== null ? <FlowChart figure={flow} size={size} text={text} /> : null}
      </div>
      {flow?.rows.length === 0 ? <p className="absolute inset-x-0 top-1/3 px-3 text-center text-xs text-muted">{text.flow.none}</p> : null}
      {flow?.rows.map(({ deal, sales, top, height, delivery }) =>
        delivery === null ? null : (
          <button key={deal} type="button" data-part="row" aria-label={text.flow.row(text.month(deal), man(sales))} onClick={() => act((p) => seek(p, delivery))} style={{ top, height }} className="absolute inset-x-0 rounded-xs hover:bg-ink/8 focus-visible:-outline-offset-2" />
        ),
      )}
    </div>
  );
}
/** 図の見かたと、単純にした点 */
function Note({ session, figure, text }: { readonly session: Session; readonly figure: FigureKey; readonly text: Text }) {
  const { paymentLag, receiptLag, advanceRate, loan } = session.run.conditions;
  const { capitalAndProfit, cash, gap } = gapOf(recordOf(session).state);
  const t = text.gap;
  return (
    <>
      {/* 取引先への影響は、どちらの図でも、いつも先頭に書く（EXP-01） */}
      {paymentLag === 0 ? null : (
        <>
          <b className="font-semibold text-ink">{receiptLag === 0 ? t.later : t.moved}</b>
          <br />
        </>
      )}
      {figure === 'gap' ? t.now(man(gap), man(capitalAndProfit), man(cash)) + t.note : text.flow.note + (advanceRate === 0 ? '' : text.flow.advance) + (loan === null ? '' : text.flow.loan)}
    </>
  );
}
