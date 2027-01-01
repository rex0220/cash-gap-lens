import { type Ref, useLayoutEffect, useRef, useState } from 'react';
import { paymentAt } from '../../explain';
import { man, type Text } from '../../text';
import type { Act } from '../hooks/use-player';
import { pause, type Player, recordOf, reset, run, seek, setSpeed, setUnit, SPEEDS, step, stepBack, toFirstShortage, UNITS, whyNotStep } from '../model/player';
import { Button, Segments } from './Button';
import { Conditions } from './Conditions';
import { OutcomeLine } from './OutcomeLine';
import { Slider } from './Slider';

const GROUP = 'flex max-w-full flex-wrap items-center gap-1.5 text-xs whitespace-nowrap text-muted';

interface ControlPanelProps {
  /** `Step`。「足して続ける」が消えた後に、フォーカスを移す先 */
  readonly stepButton: Ref<HTMLButtonElement>;
  readonly player: Player;
  readonly act: Act;
  readonly text: Text;
}

/** 操作、条件、結末の 1 行（UI-09・10）。狭い窓では、いつも要るもののほかを畳む（5.5） */
export function ControlPanel({ stepButton, player, act, text }: ControlPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const t = text.controls;
  const { session, isRunning, speed, unit, openings } = player;
  const hasLoan = session.run.conditions.loan !== null;
  const { position, reached } = session;
  const { month, kind, state } = recordOf(session);
  const stuck = whyNotStep(player);
  const whyStuck = stuck === null ? undefined : t.why[stuck === 'at-end' ? 'atEnd' : 'needsTopUp'];
  const at = text.at(month, kind, paymentAt(session.run, position));

  const place = useRef<HTMLElement>(null);
  /** フォーカスのあるつまみ。作り直すと、外れた知らせが届かないので、覚えておく */
  const focused = useRef<string | null>(null);
  // つまみを作り直したら（AD-21）、同じつまみにフォーカスを戻す。借入のつまみが消えていれば、「無し／あり」の選んであるほうへ（5.14）。移ると、`onFocus` で、消えたつまみを忘れる
  useLayoutEffect(() => {
    if (focused.current === null) return;
    const find = (selector: string): HTMLElement | null => place.current?.querySelector<HTMLElement>(selector) ?? null;
    (find(`[data-knob="${focused.current}"]`) ?? find('[data-part="loan"] [aria-pressed="true"]'))?.focus();
  }, [openings, hasLoan]);

  return (
    <section
      ref={place}
      aria-label={t.title}
      onFocus={({ target }) => void (focused.current = target.getAttribute('data-knob'))}
      // 窓からフォーカスが外れただけなら（アドレス欄を触るなど）、ページの中の位置は変わらないので、忘れない
      onBlur={({ target }) => {
        if (document.activeElement !== target) focused.current = null;
      }}
      className={`controls ${isOpen ? 'is-open' : ''} relative flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-line bg-panel px-2.5 py-1.5`}
    >
      {/* 字が替わっても、隣がずれない幅。どちらをするかは、出ている字で決める。`p.isRunning` で決めると、時計が不足で止めたのと重なった Pause が、Run になる（5.4） */}
      <Button tone="run" className="min-w-21" why={isRunning ? undefined : whyStuck} onClick={() => act(isRunning ? pause : run)}>
        {isRunning ? t.pause : t.run}
      </Button>
      <Button why={position === 0 ? t.why.atStart : undefined} onClick={() => act(stepBack)}>
        {t.stepBack}
      </Button>
      <Button ref={stepButton} why={whyStuck} onClick={() => act(step)}>
        {t.step}
      </Button>
      <Segments label={t.unit} current={unit} choices={UNITS.map((key) => ({ key, label: t.units[key] }))} onChoose={(key) => act((p) => setUnit(p, key))} />
      <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="rounded border border-line px-2 py-1 leading-4.5 font-semibold hover:bg-raised md:hidden">
        {t.more}
      </button>
      <div className={`is-more ${GROUP}`}>
        <span aria-hidden="true">{t.speed}</span>
        <Segments label={t.speedIs} current={speed} choices={SPEEDS.map((key) => ({ key, label: t.speeds[key] }))} onChoose={(key) => act((p) => setSpeed(p, key))} />
        <span aria-hidden="true">{t.times}</span>
      </div>
      <Button className="is-more" why={reached === 0 ? t.why.notMoved : undefined} onClick={() => act(reset)}>
        {t.reset}
      </Button>
      {/* 伏せている間は、足りなくならない条件でも押せる。押せないと、足りることが分かる（UI-19） */}
      <Button className="is-more" why={session.run.firstShortage === null && !player.isVeiled ? t.why.noShortage : undefined} onClick={() => act(toFirstShortage)}>
        {t.toShortage}
      </Button>
      {/* 着いたことのある所の中を、行き来する（STP-06） */}
      <Slider key={`history${openings}`} knob="history" label={t.history} range={{ min: 0, max: reached, step: 1 }} value={position} spoken={at} onSlide={(to) => act((p) => seek(p, to))} className="is-more max-w-72 flex-[1_1_8rem]" />
      <p data-part="clock" className="ml-auto text-right font-mono font-semibold text-here tabular-nums md:whitespace-nowrap">
        {state.topUps === 0 ? null : <span className="mr-3">{t.whatIf(man(state.topUps))}</span>}
        {t.clock(month)}
      </p>
      <Conditions player={player} act={act} text={text} />
      <OutcomeLine player={player} act={act} text={text} />
    </section>
  );
}
