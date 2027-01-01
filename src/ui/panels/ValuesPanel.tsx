import { TABS, type View } from '../../share/view';
import type { Text } from '../../text';
import { useMore } from '../hooks/use-more';
import type { Act } from '../hooks/use-player';
import { hasWork } from '../model/equation';
import { comparedWith, type Player } from '../model/player';
import { Segments } from './Button';
import { HistoryTab } from './HistoryTab';
import { LimitTab } from './LimitTab';
import { MoreMark } from './MoreMark';
import { Panel } from './Panel';
import { StatementsTab } from './StatementsTab';
import { VersusTab } from './VersusTab';

interface ValuesPanelProps {
  readonly player: Player;
  readonly act: Act;
  readonly view: View;
  readonly onView: (change: Partial<View>) => void;
  readonly text: Text;
}

/** 値の欄（UI-09、5.8） */
export function ValuesPanel({ player, act, view: { tab }, onView, text }: ValuesPanelProps) {
  const t = text.values;
  const { session } = player;
  const [hasMore, watch] = useMore();
  return (
    <Panel title={t.title} isTitleHidden area="values" mark={hasMore ? <MoreMark text={text} /> : null} tools={<Segments label={t.title} current={tab} choices={TABS.map((key) => ({ key, label: t.tabs[key] }))} onChoose={(key) => onView({ tab: key })} />}>
      {/* 欄を替えたら、送った所を引き継がない */}
      <div key={tab} ref={watch} className="scroll-pane min-h-0 flex-1">
        <div>
          {tab === 'tables' ? <StatementsTab session={session} isWorkShown={hasWork(session.run, comparedWith(player))} text={text} /> : null}
          {tab === 'versus' ? <VersusTab player={player} act={act} text={text} /> : null}
          {tab === 'history' ? <HistoryTab session={session} act={act} text={text} /> : null}
          {tab === 'limit' ? <LimitTab player={player} act={act} text={text} /> : null}
        </div>
      </div>
    </Panel>
  );
}
