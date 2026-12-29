import type { Session } from '../../engine';
import { TABS, type View } from '../../share/view';
import type { Text } from '../../text';
import type { Act } from '../hooks/use-player';
import { Segments } from './Button';
import { HistoryTab } from './HistoryTab';
import { LimitTab } from './LimitTab';
import { Panel } from './Panel';
import { StatementsTab } from './StatementsTab';

interface ValuesPanelProps {
  readonly session: Session;
  readonly act: Act;
  readonly view: View;
  readonly onView: (change: Partial<View>) => void;
  readonly text: Text;
}

/** 値の欄（UI-09、5.8） */
export function ValuesPanel({ session, act, view: { tab }, onView, text }: ValuesPanelProps) {
  const t = text.values;
  return (
    <Panel title={t.title} isTitleHidden area="values" tools={<Segments label={t.title} current={tab} choices={TABS.map((key) => ({ key, label: t.tabs[key] }))} onChoose={(key) => onView({ tab: key })} />}>
      {/* 欄を替えたら、送った所を引き継がない */}
      <div key={tab} className="scroll-pane min-h-0 flex-1">
        {tab === 'tables' ? <StatementsTab session={session} text={text} /> : null}
        {tab === 'history' ? <HistoryTab session={session} act={act} text={text} /> : null}
        {tab === 'limit' ? <LimitTab run={session.run} text={text} /> : null}
      </div>
    </Panel>
  );
}
