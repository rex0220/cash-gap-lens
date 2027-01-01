import { useRef, useState } from 'react';
import type { View } from '../share/view';
import { TEXTS } from '../text';
import { useLanguage } from './hooks/use-language';
import { usePlayer } from './hooks/use-player';
import { openPage, useShare } from './hooks/use-share';
import { experimentOf, open, reveal } from './model/player';
import { ControlPanel } from './panels/ControlPanel';
import { CopyButton } from './panels/CopyButton';
import { EquationPanel } from './panels/EquationPanel';
import { FigurePanel, MiniFigure } from './panels/FigurePanel';
import { FillPatterns } from './panels/Fills';
import { Header } from './panels/Header';
import { NoticeBar } from './panels/NoticeBar';
import { StoryPanel } from './panels/StoryPanel';
import { ValuesPanel } from './panels/ValuesPanel';

export function App() {
  const [language, setLanguage] = useLanguage();
  const text = TEXTS[language];
  const [{ opened, notice }] = useState(openPage);
  const [player, act] = usePlayer(opened);
  /** 見え方。会社の状態と分けて持ち、`Step Back` でも実験を選んでも変えない（5.4） */
  const [view, setView] = useState<View>(opened.view);
  const stepButton = useRef<HTMLButtonElement>(null);
  const look = (change: Partial<View>): void => {
    setView((now) => ({ ...now, ...change }));
    if (change.isAhead === true) act(reveal);
  };
  /** 図に渡す見え方。伏せている間は、「先も見せる」が切れている。選んである入り切り（view）は、そのまま持ち、共有 URL にも書く（UI-19） */
  const shown: View = player.isVeiled ? { ...view, isAhead: false } : view;
  const share = useShare({ player, act, view, first: notice, onOpen: setView });
  const copyButton = useRef<HTMLButtonElement>(null);
  const closeNotice = (): void => {
    share.closeNotice();
    copyButton.current?.focus(); // 押したボタンは消えるので
  };
  return (
    <div className="page">
      <FillPatterns />
      <Header text={text} language={language} onLanguage={setLanguage} experiment={experimentOf(player.session.run.conditions)} onExperiment={(id) => act((p) => open(p, id))}>
        <CopyButton ref={copyButton} copy={share.copy} text={text} />
      </Header>
      <NoticeBar notice={share.notice} onClose={closeNotice} text={text} />
      <ControlPanel stepButton={stepButton} player={player} act={act} text={text} />
      <main className="screen">
        <div className="lead">
          <StoryPanel stepButton={stepButton} player={player} act={act} text={text} />
          <FigurePanel player={player} act={act} view={shown} onView={look} text={text} />
        </div>
        <MiniFigure player={player} act={act} view={shown} text={text} />
        <ValuesPanel player={player} act={act} view={view} onView={look} text={text} />
        <EquationPanel player={player} text={text} />
      </main>
    </div>
  );
}
