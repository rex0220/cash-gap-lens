import { man, signedMan, type Text } from '../../text';
import { hasWork, shownOf, termsAt, type TermKey, TERMS } from '../model/equation';
import { comparedWith, type Player, recordOf } from '../model/player';
import { matchedRecord } from '../model/versus';
import { fillOf } from './Fills';

/** 式の中の、額の前に付ける記号 */
const SIGNS: Readonly<Record<TermKey, string>> = { cash: '', capital: '＝', profit: '＋', receivable: '−', workInProgress: '−', payable: '＋', advances: '＋', loan: '＋' };

/** 図の線と塗りの見本。元手と利益の累計は、合わせて 1 本の線 */
export function Swatch({ term }: { readonly term: TermKey }) {
  const isLine = term === 'cash' || term === 'capital' || term === 'profit';
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className="mr-1 inline-block size-[0.8em] shrink-0 self-center overflow-hidden rounded-xs">
      {isLine ? <path d="M0 6H12" strokeWidth={term === 'cash' ? 4 : 2.5} className={term === 'cash' ? 'stroke-ink' : 'stroke-equity'} /> : <rect width="12" height="12" fill={fillOf(term)} />}
    </svg>
  );
}

/** 式の欄（ACC-02、UI-09・14）。いまの額と、いまの取引で動いた額。比べていれば、同じ所の「前」の額も。作りかけは、開発が長い会社があるときだけ出す。終わりの場所に、単位を書く */
export function EquationPanel({ player, text }: { readonly player: Player; readonly text: Text }) {
  const t = text.equation;
  const { session } = player;
  const before = comparedWith(player);
  const earlier = before && termsAt({ run: before, position: matchedRecord(session, before).position });
  const { topUps } = recordOf(session).state;
  const isWorkShown = hasWork(session.run, before);
  const shown = new Set(shownOf(TERMS, isWorkShown));
  return (
    <section aria-label={t.title} className="equation-panel rounded-md border border-line bg-panel px-2.5 py-1">
      <dl className={isWorkShown ? 'equation has-work' : 'equation'}>
        {termsAt(session).map(({ key, amount, change }, index) => {
          if (!shown.has(key)) return null;
          const hasParts = key === 'capital' && topUps > 0;
          return (
            <div key={key} title={t.hints[key]} className="term min-w-0">
              <dt data-term={key} className="flex items-end gap-1 whitespace-nowrap text-muted">
                <span className="truncate">
                  <Swatch term={key} />
                  {t.terms[key]}
                </span>
                {change === 0 ? null : <b data-part="change" className="font-mono font-semibold text-here">{signedMan(change)}</b>}
              </dt>
              <dd className="h-5 font-mono text-[0.95rem] leading-5 font-semibold whitespace-nowrap tabular-nums">
                {SIGNS[key] === '' ? null : <span className="mr-1 text-muted">{SIGNS[key]}</span>}
                {man(amount)}
              </dd>
              {/* 短い説明の代わりに、内訳か「前」の額を出すときも、読み上げには残す（GEN-05） */}
              {earlier === null && !hasParts ? null : <dd className="sr-only">{t.hints[key]}</dd>}
              {/* 足した元手の内訳は、「前」の額や、短い説明より優先する（5.8） */}
              {hasParts ? (
                <dd data-part="parts" className="text-[0.72rem] leading-[1.15] text-here">
                  {t.parts(man(session.run.conditions.capital), man(topUps))}
                </dd>
              ) : (
                <dd data-part={earlier === null ? 'hint' : 'before'} className="hint min-h-[1.05rem] truncate text-muted">
                  {earlier === null ? t.hints[key] : `${text.versus.before} ${man(earlier[index]!.amount)}`}
                </dd>
              )}
            </div>
          );
        })}
        <div data-part="unit" className="self-center text-[0.72rem] text-muted">
          <dt>{text.unitIs}</dt>
          <dd>{text.unit}</dd>
        </div>
      </dl>
    </section>
  );
}
