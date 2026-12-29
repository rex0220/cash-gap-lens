import { type ExperimentId, EXPERIMENTS } from '../../samples';
import type { Text } from '../../text';

/** 自分で決めた条件のときに、選ぶ欄に出す値 */
const CUSTOM = 'custom';

interface HeaderProps {
  readonly text: Text;
  /** いまの条件の実験。どれとも同じでなければ `null` */
  readonly experiment: ExperimentId | null;
  readonly onExperiment: (experiment: ExperimentId) => void;
}

/** 題名と、実験を選ぶ欄 */
export function Header({ text, experiment, onExperiment }: HeaderProps) {
  return (
    <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      <h1 className="text-lg leading-7 font-bold whitespace-nowrap max-[26rem]:text-base">{text.title}</h1>
      <label className="flex max-w-full min-w-0 items-center gap-1.5 text-muted">
        <span className="max-[26rem]:sr-only">{text.experiment}</span>
        <select value={experiment ?? CUSTOM} onChange={({ target }) => onExperiment(target.value as ExperimentId)} className="max-w-full min-w-0 rounded border border-line bg-raised px-1.5 py-0.5 font-semibold text-ink">
          {EXPERIMENTS.map(({ id }) => (
            <option key={id} value={id}>
              {text.experiments[id]}
            </option>
          ))}
          {/* 選べるのは 7 つの実験だけ。条件を変えたときに、いまの状態として出す */}
          {experiment === null ? <option value={CUSTOM}>{text.custom}</option> : null}
        </select>
      </label>
    </header>
  );
}
