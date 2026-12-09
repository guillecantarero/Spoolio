import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { amounts, type Amount } from './domain';

const colors: Record<Amount, string> = { '≤100 %': '#37B86B', '<75 %': '#A2BA3B', '<50 %': '#E5A12B', '<25 %': '#E34D48' };

export function SpoolAmountButton({ amount, busy, onSelect }: { amount: Amount; busy: boolean; onSelect: (amount: Amount) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  return <div className="amount-action-control" ref={root} onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
    <button type="button" className="spool-action amount-action" disabled={busy} aria-label={`Cantidad aproximada: ${amount}`} aria-expanded={open} title="Cambiar cantidad aproximada" style={{ '--amount-color': colors[amount] } as CSSProperties} onClick={() => setOpen(value => !value)}><strong>{amount}</strong><span className="amount-action-stripe"/></button>
    {open && <div className="amount-options" role="group" aria-label="Elegir cantidad aproximada">{amounts.map(option => <button type="button" key={option} disabled={busy} aria-pressed={option === amount} style={{ '--amount-color': colors[option] } as CSSProperties} onClick={async () => { if (option === amount || await onSelect(option)) setOpen(false); }}>{option}<span/></button>)}</div>}
  </div>;
}
