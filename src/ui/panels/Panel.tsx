import type { ReactNode } from 'react';

interface PanelProps {
  readonly title: string;
  /** 見出しの横か代わりに置く、選ぶ欄 */
  readonly tools?: ReactNode;
  /** 並びでの場所（layout.css） */
  readonly area: string;
  readonly children: ReactNode;
}

/** パネルの枠。見出しと中身を持つ、画面の 1 区画。 */
export function Panel({ title, tools, area, children }: PanelProps) {
  return (
    <section aria-label={title} className={`flex flex-col gap-1 rounded-md border border-line bg-panel px-2.5 py-1 ${area}`}>
      {/* 押せないわけ（Button）は、この行のすぐ下に出す */}
      <div className="relative flex flex-wrap items-center gap-x-2 gap-y-1">
        <h2 className="text-xs leading-4.5 font-semibold text-muted">{title}</h2>
        {tools}
      </div>
      {children}
    </section>
  );
}
