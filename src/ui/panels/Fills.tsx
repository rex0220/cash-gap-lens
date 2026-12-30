import { FILLS, type FillKey, isReducing } from '../model/gap';

// 塗りの色と模様（5.6・6.8、付録 D.3・E.3）。色だけに頼らない。斜線・格子は現金を減らす側、点・縦線・横線は増やす側（UI-02・14）

const PATTERNS: Readonly<Record<FillKey, { readonly color: string; readonly marks: React.ReactNode }>> = {
  receivable: { color: 'fill-receivable stroke-receivable', marks: <path d="M-1 7 7-1M-1 1 1-1M5 7 7 5" strokeWidth="1.5" /> },
  workInProgress: { color: 'fill-work stroke-work', marks: <path d="M0 1.5H6M0 4.5H6M1.5 0V6M4.5 0V6" strokeWidth="0.9" /> },
  loan: { color: 'fill-loan stroke-loan', marks: <path d="M0 1.5H6M0 4.5H6" strokeWidth="1.3" /> },
  advances: { color: 'fill-advances stroke-advances', marks: <path d="M1.5 0V6M4.5 0V6" strokeWidth="1.1" /> },
  payable: {
    color: 'fill-payable stroke-payable',
    marks: (
      <g stroke="none">
        <circle cx="1.5" cy="1.5" r="1.15" />
        <circle cx="4.5" cy="4.5" r="1.15" />
      </g>
    ),
  },
};

/** 模様の名前。ページに 1 組だけ置き、図と式の欄の見本の両方から使う */
export const fillOf = (key: FillKey): string => `url(#fill-${key})`;

/** 模様の置き場所。隠すと、ほかの所から使えなくなるので、大きさを 0 にする */
export function FillPatterns() {
  return (
    <svg width="0" height="0" aria-hidden="true" className="absolute">
      <defs>
        {FILLS.map((key) => (
          <pattern key={key} id={`fill-${key}`} width="6" height="6" patternUnits="userSpaceOnUse" className={PATTERNS[key].color}>
            <rect width="6" height="6" stroke="none" fillOpacity={isReducing(key) ? 0.13 : 0.3} />
            {PATTERNS[key].marks}
          </pattern>
        ))}
      </defs>
    </svg>
  );
}
