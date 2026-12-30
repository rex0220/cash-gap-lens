import { type KeyboardEvent, useLayoutEffect, useRef } from 'react';
import type { Session } from '../../engine';
import { paymentAt } from '../../explain';
import { man, type Text } from '../../text';
import type { Act } from '../hooks/use-player';
import { seek } from '../model/player';

interface HistoryTabProps {
  readonly session: Session;
  readonly act: Act;
  readonly text: Text;
}

/** 上下の矢印と Home・End で、隣の行へフォーカスを動かす。行が 150 を超えるので、Tab で通るのは、いまの行だけにする */
function moveFocus(event: KeyboardEvent<HTMLElement>): void {
  const buttons = [...event.currentTarget.querySelectorAll('button')];
  const at = buttons.indexOf(event.target as HTMLButtonElement);
  const to = { ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: buttons.length - 1 }[event.key];
  if (to === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault(); // 欄を送らない
  buttons[to]?.focus();
}

/** 着いたことのある取引の一覧（STP-06）。押すと移る */
export function HistoryTab({ session: { run, position, reached }, act, text }: HistoryTabProps) {
  const t = text.values.history;
  const head = useRef<HTMLTableSectionElement>(null);
  const here = useRef<HTMLTableRowElement>(null);
  // いまの行が見える所まで、欄の中だけを送る。`scrollIntoView` は、ページまで送ってしまう
  useLayoutEffect(() => {
    const pane = here.current?.closest('.scroll-pane');
    if (!here.current || !head.current || !pane) return;
    const [row, box] = [here.current.getBoundingClientRect(), pane.getBoundingClientRect()];
    const top = box.top + head.current.getBoundingClientRect().height;
    if (row.top < top) pane.scrollTop += row.top - top;
    else if (row.bottom > box.bottom) pane.scrollTop += row.bottom - box.bottom;
  }, [run, position]);
  return (
    <table aria-label={t.name} className="sheet is-stacked history">
      <thead ref={head}>
        <tr>
          <th scope="col">{text.unit}</th>
          <th scope="col" className="is-text">
            {t.kind}
          </th>
          <th scope="col">{t.amount}</th>
          <th scope="col">{t.cash}</th>
          <th scope="col">{t.profit}</th>
        </tr>
      </thead>
      <tbody onKeyDown={moveFocus}>
        {run.records.slice(0, reached + 1).map(({ month, kind, amount, state: { balances } }, index) => {
          const isHere = index === position;
          return (
            // 行のどこを押しても移る。ボタンを押した知らせも、ここに届く
            <tr key={index} ref={isHere ? here : undefined} aria-current={isHere ? 'true' : undefined} onClick={() => act((p) => seek(p, index))} className={`cursor-pointer hover:bg-raised ${isHere ? 'font-semibold text-here' : ''}`}>
              <td className="is-text whitespace-nowrap">{text.month(month)}</td>
              <td className="is-text">
                <button type="button" tabIndex={isHere ? 0 : -1} aria-label={text.at(month, kind, paymentAt(run, index))} className="w-full text-left focus-visible:-outline-offset-2">
                  {text.kinds[kind]}
                </button>
              </td>
              <td>{man(amount)}</td>
              <td>{man(balances.cash)}</td>
              <td>{man(balances.sales - balances.costOfSales)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
