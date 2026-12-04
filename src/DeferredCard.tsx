import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Reserve a lightweight slot; mount SVGs as the card approaches the viewport.
 * Retain mounted cards for keyboard focus and use CSS to skip offscreen painting. */
export function DeferredCard({ eager, label, children }: { eager: boolean; label: string; children: () => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(eager);
  const focusAfterLoad = useRef(false);
  useEffect(() => {
    if (ready && focusAfterLoad.current) { focusAfterLoad.current = false; ref.current?.querySelector<HTMLButtonElement>('article button')?.focus(); }
  }, [ready]);
  useEffect(() => {
    if (ready) return;
    if (!('IntersectionObserver' in window)) { setReady(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setReady(true); observer.disconnect(); }
    }, { rootMargin: '500px' });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ready]);
  const reveal = () => { focusAfterLoad.current = true; setReady(true); };
  return <div ref={ref} className="deferred-card">{ready ? children() : <button className="deferred-placeholder" onFocus={reveal} onClick={reveal} aria-label={`Mostrar ${label}`}>{label}</button>}</div>;
}
