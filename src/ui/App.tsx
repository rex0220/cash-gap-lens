import { useRef, useState } from 'react';
import { FIRST_VIEW, type View } from '../share/view';
import { TEXT as text } from '../text';
import { usePlayer } from './hooks/use-player';
import { experimentOf, open } from './model/player';
import { ControlPanel } from './panels/ControlPanel';
import { EquationPanel } from './panels/EquationPanel';
import { FigurePanel, MiniFigure } from './panels/FigurePanel';
import { FillPatterns } from './panels/Fills';
import { Header } from './panels/Header';
import { StoryPanel } from './panels/StoryPanel';
import { ValuesPanel } from './panels/ValuesPanel';

export function App() {
  const [player, act] = usePlayer();
  /** 見え方。会社の状態と分けて持ち、`Step Back` でも実験を選んでも変えない（5.4） */
  const [view, setView] = useState<View>(FIRST_VIEW);
  const stepButton = useRef<HTMLButtonElement>(null);
  const { session } = player;
  const look = (change: Partial<View>): void => setView((now) => ({ ...now, ...change }));
  return (
    <div className="page">
      <FillPatterns />
      <Header text={text} experiment={experimentOf(session.run.conditions)} onExperiment={(id) => act((p) => open(p, id))} />
      <ControlPanel stepButton={stepButton} player={player} act={act} text={text} />
      <main className="screen">
        <div className="lead">
          <StoryPanel stepButton={stepButton} player={player} act={act} text={text} />
          <FigurePanel session={session} act={act} view={view} onView={look} text={text} />
        </div>
        <MiniFigure session={session} act={act} view={view} text={text} />
        <ValuesPanel session={session} act={act} view={view} onView={look} text={text} />
        <EquationPanel session={session} text={text} />
      </main>
    </div>
  );
}
