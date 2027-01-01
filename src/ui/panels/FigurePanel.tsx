import { type Conditions, dueMonthOf, gapOf, receiptMonthOf, type Run, type Session } from '../../engine';
import { differencesOf } from '../../explain';
import { type FigureKey, FIGURES, SPANS, type View } from '../../share/view';
import { man, type Text } from '../../text';
import { useMore } from '../hooks/use-more';
import { chartTextOf, useSize } from '../hooks/use-size';
import type { Act } from '../hooks/use-player';
import { flowFigure } from '../model/flow';
import { gapFigure, spanFor } from '../model/gap';
import { compare, comparedWith, type Player, recordOf, seek, toDivergence } from '../model/player';
import { writtenDifference, writtenDivergence } from '../model/versus';
import { Button, Segments } from './Button';
import { FlowChart } from './FlowChart';
import { GapChart } from './GapChart';
import { GazeButton } from './Gaze';
import { MoreMark } from './MoreMark';
import { Panel } from './Panel';

interface FiguresProps {
  readonly player: Player;
  readonly act: Act;
  readonly view: View;
  readonly text: Text;
}
interface FigurePanelProps extends FiguresProps {
  readonly onView: (change: Partial<View>) => void;
}

/** 大きい図の欄。図を選ぶボタン、見え方、図、図の下の説明（5.5） */
export function FigurePanel({ onView, ...props }: FigurePanelProps) {
  const { player, act, view, text } = props;
  const { session, isComparing } = player;
  const { figure } = view;
  const [hasMore, watch] = useMore();
  return (
    <Panel
      title={text[figure].title}
      isTitleHidden
      area="figure"
      mark={hasMore ? <MoreMark text={text} /> : null}
      tools={
        <>
          <Segments label={text.chooseFigure} current={figure} choices={FIGURES.map((key) => ({ key, label: text[key].title }))} onChoose={(key) => onView({ figure: key })} />
          <GazeButton speed={player.speed} act={act} text={text} />
          <div className="ml-auto flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-1">
            <Button isOn={isComparing} why={session.before === null ? text.versus.noBefore : undefined} onClick={() => act((p) => compare(p, !p.isComparing))}>
              {text.versus.title}
            </Button>
            {figure === 'gap' ? <GapTools month={recordOf(session).month} view={view} onView={onView} text={text} /> : null}
          </div>
        </>
      }
    >
      <Figure {...props} figure={figure} isSmall={false} />
      <div ref={watch} className="figure-note scroll-pane text-[0.72rem] leading-[1.35] text-muted">
        <p>
          <Note session={session} before={comparedWith(player)} figure={figure} text={text} />
        </p>
      </div>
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
    <>
      <Button isOn={view.isAhead} onClick={() => onView({ isAhead: !view.isAhead })}>
        {t.ahead}
      </Button>
      <Segments label={t.span} current={spanFor(view.span, month)} choices={SPANS.map((key) => ({ key, label: String(key), why: key < month ? t.tooNarrow(month) : undefined }))} onChoose={(span) => onView({ span })} />
      <span aria-hidden="true" className="text-xs text-muted">
        {t.months}
      </span>
    </>
  );
}

/** 小さい図の、押せる行の高さ。これより低いと、狙って押せない（設計書 6.8） */
const LEAST_ROW = 8;

/** 遅れる代金の、どの注文かと、予定の月と、入る月（UI-25）。無ければ `null` */
const lateOf = (conditions: Conditions): { readonly deal: number; readonly due: number; readonly receipt: number } | null => {
  const deal = conditions.delay?.deal;
  return deal === undefined ? null : { deal, due: dueMonthOf(conditions, deal), receipt: receiptMonthOf(conditions, deal) };
};

/** 図 1 つ。大きさを測って描く。取引の流れの行と、分かれ目の ◇ のボタンを上に重ねる */
function Figure({ figure, player, act, view, isSmall, text }: FiguresProps & { readonly figure: FigureKey; readonly isSmall: boolean }) {
  const [measured, measure] = useSize();
  const { session } = player;
  const before = comparedWith(player);
  const { state, shortage } = recordOf(session);
  const { receivables, payables, works, balances } = state;
  const isLong = session.run.conditions.developmentMonths > 1;
  const { capitalAndProfit, cash, gap } = gapOf(state);
  const late = lateOf(session.run.conditions);
  const waiting = late && receivables.find(({ deal }) => deal === late.deal);
  // 出していない図（狭い窓の、小さい図）は、大きさが 0 になる
  const size = measured === null || measured.width === 0 || measured.height === 0 ? null : { width: measured.width, height: measured.height, fontSize: chartTextOf(measured, isSmall), isSmall };
  const gapDrawn = figure === 'gap' && size !== null ? gapFigure(session, before, view, size, text) : null;
  const flow = figure === 'flow' && size !== null ? flowFigure(session, size, text) : null;
  const name =
    figure === 'gap'
      ? text.gap.name(man(capitalAndProfit), man(cash), man(gap), shortage && man(shortage.short), before !== null)
      : text.flow.name(receivables.length, man(balances.receivable), new Set(payables.map(({ deal }) => deal)).size, man(balances.payable)) + (isLong ? text.flow.works(works.length, man(balances.workInProgress)) : '') + (waiting ? text.flow.lateName(waiting.deal, man(waiting.amount), late.due, late.receipt) : '');
  const rowName = (deal: number, sales: string, costs: readonly string[], isDelivered: boolean): string => {
    const lateRow = deal === late?.deal ? text.flow.lateRow(late.due, late.receipt) : '';
    return isLong ? text.flow.longRow(deal, sales, costs, lateRow, isDelivered) : text.flow.row(deal, sales, lateRow);
  };
  return (
    <div ref={measure} className="stage relative min-h-0 flex-1 overflow-hidden">
      {/* 読み上げでは、図の中身は 1 つの名前になるので、ボタンは外に置く */}
      <div role="img" aria-label={name} className="absolute inset-0">
        {gapDrawn !== null && size !== null ? <GapChart figure={gapDrawn} size={size} text={text} /> : null}
        {flow !== null && size !== null ? <FlowChart figure={flow} size={size} text={text} /> : null}
      </div>
      {flow?.rows.length === 0 ? <p className="absolute inset-x-0 top-1/3 px-3 text-center text-xs text-muted">{text.flow.none}</p> : null}
      {flow?.rows.map(({ deal, sales, costs, top, height, goal }) =>
        goal === null || (isSmall && height < LEAST_ROW) ? null : (
          <button
            key={deal}
            type="button"
            data-part="row"
            data-low={!isSmall && height < 24 ? true : undefined}
            aria-label={rowName(deal, man(sales), costs.map(man), goal.kind === 'deliver')}
            onClick={() => act((p) => seek(p, goal.position))}
            style={{ top, height }}
            className="absolute inset-x-0 rounded-xs hover:bg-ink/8 focus-visible:-outline-offset-2"
          />
        ),
      )}
      {gapDrawn?.splits.map(({ what, divergence, x, y }) => (
        <button key={what} type="button" data-part="split" aria-label={text.versus.splitName(text.versus.toSplit[what], writtenDivergence(divergence, text))} onClick={() => act((p) => toDivergence(p, what))} style={{ left: x - 12, top: y - 12 }} className="absolute size-6 rounded-xs hover:bg-ink/15 focus-visible:-outline-offset-2" />
      ))}
    </div>
  );
}
/** 図の見かたと、単純にした点 */
function Note({ session, before, figure, text }: { readonly session: Session; readonly before: Run | null; readonly figure: FigureKey; readonly text: Text }) {
  const { paymentLag, receiptLag, advanceRate, developmentMonths, loan } = session.run.conditions;
  const { capitalAndProfit, cash, gap } = gapOf(recordOf(session).state);
  const t = text.gap;
  const flow = developmentMonths === 1 ? text.flow : text.flow.long;
  const late = figure === 'flow' ? lateOf(session.run.conditions) : null;
  return (
    <>
      {/* 取引先への影響は、どちらの図でも、いつも先頭に書く（EXP-01） */}
      {paymentLag === 0 ? null : (
        <>
          <b className="font-semibold text-ink">{receiptLag === 0 && developmentMonths === 1 ? t.later : t.moved}</b>
          <br />
        </>
      )}
      {/* 「遅れ」の字が入らない図でも、予定の月と、入る月が分かるように、読み方より先に書く（P66） */}
      {late === null ? null : <span data-part="late-note">{text.flow.lateNote(late.deal, late.due, late.receipt) + text.space}</span>}
      {figure === 'gap' ? t.now(man(gap), man(capitalAndProfit), man(cash)) + text.space : null}
      {before === null ? null : <Compared session={session} before={before} figure={figure} text={text} />}
      {(figure === 'gap' ? [t.note, ...(developmentMonths === 1 ? [] : [t.covered])] : [flow.note, ...(advanceRate === 0 ? [] : [flow.advance]), ...(loan === null ? [] : [text.flow.loan])]).join(text.space)}
    </>
  );
}
/** 「前」の線と、違う条件（CMP-06） */
function Compared({ session, before, figure, text }: { readonly session: Session; readonly before: Run; readonly figure: FigureKey; readonly text: Text }) {
  const t = text.versus;
  const differences = differencesOf(before.conditions, session.run.conditions).map((each) => writtenDifference(each, text));
  const written = differences.length === 0 ? t.same : differences.join(text.comma);
  return (
    <span data-part="differences">
      {figure === 'gap' ? t.lines(before.firstShortage !== null) + text.space : null}
      {t.different}
      <b className="font-semibold text-ink">{written}</b>
      {(written.endsWith(t.stop) ? '' : t.stop) + text.space}
      {differences.length > 1 ? t.many + text.space : null}
    </span>
  );
}
