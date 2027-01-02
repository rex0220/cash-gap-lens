import { type MouseEvent, type ReactNode, type Ref, useId } from 'react';

const TONES = {
  usual: 'whitespace-nowrap border-line text-ink not-aria-disabled:hover:bg-raised',
  /** 文が長いボタン。狭い欄では折り返す */
  long: 'border-line text-left text-ink not-aria-disabled:hover:bg-raised',
  run: 'whitespace-nowrap border-ok text-ok not-aria-disabled:hover:bg-ok/15',
  /** 不足で止まったときに、先へ進む操作。これも文が長い */
  fix: 'border-here text-left text-ink not-aria-disabled:hover:bg-here/15',
} as const;

/** 押せないわけ。重ねるか、フォーカスを移すと出す（layout.css）。読み上げでは、ボタンの説明になる */
function Why({ id, children }: { readonly id: string; readonly children: string }) {
  return (
    <span id={id} aria-hidden="true" className="why rounded border border-changed bg-raised px-2 py-1 text-xs leading-4.5 font-normal text-ink">
      {children}
    </span>
  );
}
/** 押せないボタンの属性。`disabled` にすると、押したばかりのボタンからキーボードの位置が外れ、わけも読めないので、`aria-disabled` にする */
const blocked = (isBlocked: boolean, id: string) => (isBlocked ? { 'aria-disabled': true, 'aria-describedby': id } : {});

interface ButtonProps {
  readonly ref?: Ref<HTMLButtonElement>;
  readonly onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  /** 押せないわけ。省くと、押せる */
  readonly why?: string | undefined;
  /** 目立たせる操作 */
  readonly tone?: keyof typeof TONES;
  /** 入り切りのボタンなら、入っているか */
  readonly isOn?: boolean;
  /** 押すとダイアログが開くボタンなら */
  readonly opens?: 'dialog';
  /** 重ねると出す、短い説明 */
  readonly note?: string;
  /** 読み上げの名前。省くと、見えている字 */
  readonly name?: string | undefined;
  /** 条件の欄で、同じ所のものを見分ける名前。作り直した後に、フォーカスを戻すのに使う（Slider.tsx と同じ） */
  readonly knob?: string;
  readonly className?: string;
  readonly children: ReactNode;
}

/** 操作のボタン。形は、ほかの Lens にそろえる（UI-12） */
export function Button({ ref, onClick, why, tone = 'usual', isOn, opens, note, name, knob, className = '', children }: ButtonProps) {
  const id = useId();
  return (
    <button
      ref={ref}
      type="button"
      data-knob={knob}
      aria-label={name}
      onClick={why === undefined ? onClick : undefined}
      aria-pressed={isOn}
      aria-haspopup={opens}
      title={note}
      {...blocked(why !== undefined, id)}
      className={`rounded border px-2 py-1 text-[0.8125rem] leading-4.5 font-semibold aria-disabled:cursor-not-allowed aria-disabled:border-line aria-disabled:text-faint aria-pressed:bg-here/20 aria-pressed:text-here aria-pressed:underline aria-pressed:underline-offset-4 ${TONES[tone]} ${className}`}
    >
      {children}
      {why === undefined ? null : <Why id={id}>{why}</Why>}
    </button>
  );
}

interface Choice<T> {
  readonly key: T;
  readonly label: string;
  /** 読み上げの名前と、その言語。省くと、`label` のまま */
  readonly name?: string;
  readonly lang?: string;
  /** 選べないわけ。省くと、選べる */
  readonly why?: string | undefined;
}
interface SegmentsProps<T> {
  readonly label: string;
  readonly choices: readonly Choice<T>[];
  readonly current: T;
  readonly onChoose: (key: T) => void;
}

/** 区切り線でつないだ、1 列のボタン。1 つを選ぶ */
export function Segments<T extends string | number>({ label, choices, current, onChoose }: SegmentsProps<T>) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className="flex max-w-full flex-wrap overflow-hidden rounded border border-line">
      {choices.map(({ key, label: text, name, lang, why }) => (
        <button
          key={key}
          type="button"
          aria-label={name}
          lang={lang}
          aria-pressed={key === current}
          onClick={why === undefined ? () => onChoose(key) : undefined}
          {...blocked(why !== undefined, `${id}${key}`)}
          className={`border-line px-1.5 text-[0.78rem] leading-5.5 font-semibold whitespace-nowrap not-first:border-l focus-visible:-outline-offset-2 aria-disabled:cursor-not-allowed aria-disabled:text-faint ${key === current ? 'bg-here/20 text-here underline underline-offset-4' : 'text-ink not-aria-disabled:hover:bg-raised'}`}
        >
          {text}
          {why === undefined ? null : <Why id={`${id}${key}`}>{why}</Why>}
        </button>
      ))}
    </div>
  );
}
