import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { gapOf } from '../../engine';
import { man, type Text } from '../../text';
import { useAddressChange } from '../hooks/use-address';
import { useAwake } from '../hooks/use-awake';
import { useGaze } from '../hooks/use-gaze';
import type { Act } from '../hooks/use-player';
import { gazeTextOf, useSize } from '../hooks/use-size';
import { hasWork, shownOf } from '../model/equation';
import { FILLS, gapFigure } from '../model/gap';
import { recordOf, refresh, type Speed } from '../model/player';
import { Button } from './Button';
import { Swatch } from './EquationPanel';
import { GapChart } from './GapChart';

interface GazeProps {
  readonly speed: Speed;
  readonly text: Text;
}

/** 「眺める」のボタン（UI-11、設計書 5.11）。入るときと終えるときに、再生を止めて、つまみを作り直す（AD-21） */
export function GazeButton({ speed, act, text }: GazeProps & { readonly act: Act }) {
  const button = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        ref={button}
        opens="dialog"
        note={text.gaze.note}
        onClick={() => {
          act(refresh);
          setIsOpen(true);
        }}
      >
        {text.gaze.open}
      </Button>
      {/* 図の欄の並びの決まりが掛からないように、ページの終わりに置く */}
      {isOpen
        ? createPortal(
            <GazeDialog
              speed={speed}
              text={text}
              onClose={() => {
                act(refresh);
                setIsOpen(false);
                button.current?.focus({ preventScroll: true });
              }}
            />,
            document.body,
          )
        : null}
    </>
  );
}

/**
 * 窓いっぱいのすき間の図。描かれたら開き、閉じたら onClose を呼ぶので、親が外す。
 * ブラウザーの `<dialog>` を `showModal()` で開く。後ろの操作を止めることと、Esc で閉じることは、ブラウザーに任せる。
 */
function GazeDialog({ speed, text, onClose }: GazeProps & { readonly onClose: () => void }) {
  const t = text.gaze;
  const dialog = useRef<HTMLDialogElement>(null);
  const isFinished = useRef(false);
  /** 指かマウスで、「戻る」が消えている間に押したか。指では、押してすぐに出した「戻る」に、そのままクリックが届く */
  const isBlind = useRef(false);
  const { id, session, view } = useGaze(speed);
  const [isAwake, wake] = useAwake();
  const [isOnBack, setIsOnBack] = useState(false);
  const [measured, measure] = useSize();

  useEffect(() => {
    const { current } = dialog;
    // StrictMode は、この処理を 2 回行う。後始末で閉じると、close が来て、親が外してしまう
    if (current === null || current.open) return;
    current.showModal();
    current.focus(); // 「戻る」に置くと、いつまでも消えない
  }, []);

  /** 閉じて、すぐに親に知らせる。close の出来事は後から届く */
  const finish = (): void => {
    if (isFinished.current) return;
    isFinished.current = true;
    dialog.current?.close();
    onClose();
  };
  useAddressChange(finish); // 別の URL を開くか、開けないことを知らせるので、終える（5.11）

  const { month, state, shortage } = recordOf(session);
  const { capitalAndProfit, cash, gap } = gapOf(state);
  const size = measured === null || measured.width === 0 || measured.height === 0 ? null : { width: measured.width, height: measured.height, fontSize: gazeTextOf(measured), isSmall: false };
  const isShown = isAwake || isOnBack;
  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-label={t.title}
      onCancel={finish}
      onClose={finish}
      onPointerMove={wake}
      onPointerDown={() => {
        isBlind.current = !isShown;
        wake();
      }}
      onKeyDown={wake}
      className={`fixed inset-0 m-0 size-full max-h-none max-w-none overflow-x-hidden overflow-y-auto bg-panel p-0 text-ink outline-none ${isShown ? '' : 'cursor-none'}`}
    >
      <div className="gaze">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 data-part="gaze-name" className="text-lg leading-7 font-bold">
            {text.experiments[id]}
          </h2>
          <p data-part="gaze-at" className={`font-semibold tabular-nums ${shortage === null ? 'text-here' : 'text-bad'}`}>
            {shortage === null ? t.end(month) : t.short(month, shortage.payment, man(shortage.short))}
          </p>
          <p className="text-xs text-muted">{t.within}</p>
          <button
            type="button"
            onClick={({ detail }) => {
              if (isBlind.current && detail > 0) isBlind.current = false; // 初めの 1 回は、出すだけ。キーと読み上げソフトから押すと、detail は 0
              else finish();
            }}
            onFocus={() => setIsOnBack(true)}
            onBlur={() => setIsOnBack(false)}
            className={`ml-auto rounded border border-line px-2.5 py-1 text-sm font-semibold transition-opacity duration-300 hover:bg-raised ${isShown ? '' : 'pointer-events-none opacity-0'}`}
          >
            {t.back}
          </button>
        </div>
        <p data-part="gaze-look" className="gaze-look">
          {t.looks[id]}
        </p>
        <div ref={measure} className="gaze-stage">
          <div role="img" aria-label={text.gap.name(man(capitalAndProfit), man(cash), man(gap), shortage && man(shortage.short), session.before !== null)} className="absolute inset-0">
            {size === null ? null : <GapChart figure={gapFigure(session, session.before, view, size, text)} size={size} text={text} />}
          </div>
        </div>
        {/* 式の欄と、図の下の説明が見えないので、塗りの見本と、0 より下の読み方を置く（UI-02） */}
        <p data-part="legend" className="flex flex-wrap gap-x-4 text-xs text-muted">
          {shownOf(FILLS, hasWork(session.run, session.before)).map((key) => (
            <span key={key} className="whitespace-nowrap">
              <Swatch term={key} />
              {text.equation.terms[key]}
            </span>
          ))}
          {session.before === null ? null : <span>{text.versus.lines(session.before.firstShortage !== null)}</span>}
          <span className="gaze-note">{text.gap.note + (session.run.conditions.developmentMonths === 1 ? '' : text.space + text.gap.covered)}</span>
        </p>
      </div>
    </dialog>
  );
}
