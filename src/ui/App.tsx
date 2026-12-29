import { useRef, useState } from 'react';
import { FIRST_VIEW, type View } from '../share/view';
import { TEXT as text } from '../text';
import { usePlayer } from './hooks/use-player';
import { experimentOf, open } from './model/player';
import { ControlPanel } from './panels/ControlPanel';
import { EquationPanel } from './panels/EquationPanel';
import { FillPatterns } from './panels/Fills';
import { GapPanel } from './panels/GapPanel';
import { Header } from './panels/Header';
import { Panel } from './panels/Panel';
import { StoryPanel } from './panels/StoryPanel';

/** まだ作っていない欄（5.16） */
const Pending = ({ title, area }: { readonly title: string; readonly area: string }) => (
  <Panel title={title} area={area}>
    <p className="text-muted">{text.pending}</p>
  </Panel>
);

export function App() {
  const [player, act] = usePlayer();
  /** 見え方。会社の状態と分けて持ち、`Step Back` でも実験を選んでも変えない（5.4） */
  const [view, setView] = useState<View>(FIRST_VIEW);
  const stepButton = useRef<HTMLButtonElement>(null);
  const { session } = player;
  return (
    <div className="page">
      <FillPatterns />
      <Header text={text} experiment={experimentOf(session.run.conditions)} onExperiment={(id) => act((p) => open(p, id))} />
      <ControlPanel stepButton={stepButton} player={player} act={act} text={text} />
      <main className="screen">
        <div className="lead">
          <StoryPanel stepButton={stepButton} player={player} act={act} text={text} />
          <GapPanel session={session} view={view} onView={(change) => setView((now) => ({ ...now, ...change }))} text={text} />
        </div>
        <Pending title={text.flow.title} area="mini" />
        <Pending title={text.values.title} area="values" />
        <EquationPanel session={session} text={text} />
      </main>
    </div>
  );
}
