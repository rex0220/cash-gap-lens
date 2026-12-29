import type { MouseEvent, RefObject } from 'react';
import { man, type Text } from '../../text';
import type { Act } from '../hooks/use-player';
import { isAtNewShortage, type Player, recordOf, topUp } from '../model/player';
import { Button } from './Button';
import { Panel } from './Panel';

interface StoryPanelProps {
  readonly stepButton: RefObject<HTMLButtonElement | null>;
  readonly player: Player;
  readonly act: Act;
  readonly text: Text;
}

/** いま起きたこと。文は、実装の 4 で書く。不足で止まったときの続け方だけは、先へ進むのに要るので、ここに置く（5.4） */
export function StoryPanel({ stepButton, player: { session }, act, text }: StoryPanelProps) {
  const t = text.story;
  const { month, kind, shortage } = recordOf(session);
  /** 押すと、このボタンは消える。フォーカスがあれば、次に使う `Step` へ移しておく（5.14） */
  const goOn = ({ currentTarget }: MouseEvent<HTMLButtonElement>): void => {
    if (document.activeElement === currentTarget) stepButton.current?.focus({ preventScroll: true });
    act(topUp);
  };
  return (
    <Panel title={t.title} area="story">
      <div className="scroll-pane min-h-0 flex-1">
        <h3 className="text-sm font-semibold">{month === 0 ? text.kinds.start : t.heading(text.month(month), text.kinds[kind])}</h3>
        {shortage === null ? null : (
          <Button tone="fix" className="my-1" onClick={goOn}>
            {isAtNewShortage(session) ? t.topUp(man(shortage.short)) : t.goOn(man(shortage.short))}
          </Button>
        )}
        <p className="text-muted">{text.pending}</p>
      </div>
    </Panel>
  );
}
