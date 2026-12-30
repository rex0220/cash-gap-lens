import { type MouseEvent, type RefObject, useLayoutEffect, useMemo, useRef } from 'react';
import type { Entry } from '../../engine';
import { explain, type Story } from '../../explain';
import { man, signedMan, tellStory, type Text } from '../../text';
import type { Act } from '../hooks/use-player';
import { comparedWith, isAtNewShortage, type Player, seek, topUp } from '../model/player';
import { Button } from './Button';
import { Panel } from './Panel';

interface StoryPanelProps {
  /** `Step`。不足のときのボタンが消えた後に、フォーカスを移す先 */
  readonly stepButton: RefObject<HTMLButtonElement | null>;
  readonly player: Player;
  readonly act: Act;
  readonly text: Text;
}

/** いま起きたこと（UI-03・04、設計書 5.10）。題、「利益 ±／現金 ±」、本文、仕訳か、不足のときのボタン */
export function StoryPanel({ stepButton, player, act, text }: StoryPanelProps) {
  const t = text.story;
  const { session, isRunning } = player;
  const { run, position } = session;
  const before = comparedWith(player);
  const story = useMemo(() => explain(run, position, before), [run, position, before]);
  const { title, paragraphs } = useMemo(() => tellStory(story, text), [story, text]);

  // 取引が替わったら、初めから見せる。言語を替えただけなら、送った所のまま
  const pane = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (pane.current !== null) pane.current.scrollTop = 0;
  }, [run, position]);

  return (
    <Panel title={t.title} area="story">
      <div ref={pane} className="scroll-pane min-h-0 flex-1">
        <div className={`told ${story.scene.kind === 'shortage' ? 'is-short' : ''}`}>
          <div className="told-head">
            <h3 className="text-sm leading-5 font-semibold">{title}</h3>
            <p data-part="moved" className="flex flex-wrap gap-x-4 font-semibold">
              <MovedBy name={t.profit} amount={story.moved.profit} still={t.still} />
              <MovedBy name={t.cash} amount={story.moved.cash} still={t.still} />
              {t.unit === null ? null : <span className="text-xs leading-[1.5] font-normal text-muted">{t.unit}</span>}
            </p>
          </div>
          <div className="told-body">
            {paragraphs.map((paragraph) => (
              <p key={paragraph} data-part="paragraph" className="mt-0.5">
                {paragraph}
              </p>
            ))}
          </div>
          <div className="entry">
            {story.scene.kind === 'shortage' ? <GoOn short={story.scene.short} unpaid={story.unpaid} isNew={isAtNewShortage(session)} stepButton={stepButton} act={act} text={text} /> : <Journal entry={story.entry} text={text} />}
          </div>
        </div>
      </div>
      {/* 進めるたびに、題を読み上げに知らせる。割り込まない。動いている間は空にして、知らせない（5.14） */}
      <p role="status" className="sr-only">
        {isRunning ? '' : title}
      </p>
    </Panel>
  );
}

/** 動いた額。動かなければ、そう書く（UI-03） */
function MovedBy({ name, amount, still }: { readonly name: string; readonly amount: number; readonly still: string }) {
  return (
    <span className={amount === 0 ? 'font-normal text-muted' : ''}>
      {name} <b className={amount === 0 ? 'font-normal' : 'font-mono text-here'}>{amount === 0 ? still : signedMan(amount)}</b>
    </span>
  );
}

/** 仕訳（ACC-01）。1 行に 1 つの科目。左右に分けると、英語の長い科目の名前が、低い窓に収まらない */
function Journal({ entry, text: { story: t } }: { readonly entry: Entry | null; readonly text: Text }) {
  if (entry === null) return <p className="text-muted">{t.noEntry}</p>;
  const rows = (['debit', 'credit'] as const).flatMap((side) => entry[side].map((line) => ({ side, ...line })));
  return (
    <table className="w-full">
      <caption className="text-left text-muted">{t.entry}</caption>
      <tbody>
        {rows.map(({ side, account, amount }) => (
          <tr key={account}>
            <th scope="row" className="text-left font-normal">
              <span className="mr-0.5 whitespace-nowrap text-muted">{t[side]}</span> {t.accounts[account]}
            </th>
            <td className="text-right align-bottom font-mono tabular-nums">{man(amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface GoOnProps extends Pick<StoryPanelProps, 'stepButton' | 'act' | 'text'> {
  readonly short: number;
  readonly unpaid: Story['unpaid'];
  /** 初めて着いた不足か、足した後に戻ってきた不足か */
  readonly isNew: boolean;
}
/** 不足のとき。足して続けるボタンと、まだ入金されていない売上の、納品へ戻るボタン（BIZ-06、STP-04） */
function GoOn({ short, unpaid, isNew, stepButton, act, text: { story: t } }: GoOnProps) {
  /** 押すと、ここのボタンは消える。フォーカスがあれば、次に使う `Step` へ移しておく（5.14） */
  const leaving = (operate: Parameters<Act>[0]) => ({ currentTarget }: MouseEvent<HTMLButtonElement>): void => {
    if (document.activeElement === currentTarget) stepButton.current?.focus({ preventScroll: true });
    act(operate);
  };
  return (
    <div className="flex flex-col items-start gap-1">
      <Button tone="fix" onClick={leaving(topUp)}>
        {isNew ? t.topUp(man(short)) : t.goOn(man(short))}
      </Button>
      <p className="text-muted">{t.unpaid}</p>
      {unpaid.map(({ deal, amount, delivery }) => (
        <Button key={deal} tone="long" onClick={leaving((p) => seek(p, delivery))}>
          {t.toDelivery(deal, man(amount))}
        </Button>
      ))}
    </div>
  );
}
