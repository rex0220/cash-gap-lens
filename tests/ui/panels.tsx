import { render } from '@testing-library/react';
import { useReducer, useRef, useState } from 'react';
import { type Conditions, openSession, type Session } from '../../src/engine';
import { FIRST_VIEW, type View } from '../../src/share/view';
import { type Language, TEXTS } from '../../src/text';
import { createPlayer, type Player } from '../../src/ui/model/player';
import { EquationPanel } from '../../src/ui/panels/EquationPanel';
import { FigurePanel, MiniFigure } from '../../src/ui/panels/FigurePanel';
import { StoryPanel } from '../../src/ui/panels/StoryPanel';
import { ValuesPanel } from '../../src/ui/panels/ValuesPanel';

// 図・値の欄・式の欄・解説を、状態を直に渡して描く。画面でまだ選べない条件の、どの所も描ける

export function Panels({ first, figure, tab, language }: { readonly first: Player; readonly figure: View['figure']; readonly tab: View['tab']; readonly language: Language }) {
  const [player, act] = useReducer((now: Player, operate: (player: Player) => Player) => operate(now), first);
  const [view, setView] = useState<View>({ ...FIRST_VIEW, figure, tab });
  const step = useRef<HTMLButtonElement>(null);
  const props = { player, act, view, onView: (change: Partial<View>) => setView((now) => ({ ...now, ...change })), text: TEXTS[language] };
  return (
    <>
      <FigurePanel {...props} />
      <MiniFigure {...props} />
      <ValuesPanel {...props} />
      <EquationPanel player={player} text={TEXTS[language]} />
      <StoryPanel stepButton={step} player={player} act={act} text={TEXTS[language]} />
      <button ref={step}>Step</button>
    </>
  );
}
interface Scene {
  readonly before?: Conditions;
  readonly isComparing?: boolean;
  readonly figure?: View['figure'];
  readonly tab?: View['tab'];
  readonly language?: Language;
}
/** 共有 URL で開いたときと同じに、結末を伏せない */
export const playerOf = (session: Session, isComparing = false): Player => createPlayer({ session, isComparing, view: FIRST_VIEW, unit: 'transaction', isVeiled: false });
/** 状態を直に渡して描く。「前」があれば、比べる */
export function showAt(after: Conditions, position: number, { before, isComparing = before !== undefined, figure = 'gap', tab = 'versus', language = 'ja' }: Scene = {}): void {
  const session = openSession(after, before ?? null, { position, reached: position });
  render(<Panels first={playerOf(session, isComparing)} figure={figure} tab={tab} language={language} />);
}
