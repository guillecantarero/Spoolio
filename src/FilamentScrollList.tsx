import { useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent } from 'react';

export function FilamentScrollList({ children }: { children: ReactNode }) {
  const list = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState({ size: 100, position: 0 });
  function measure() {
    const el = list.current;
    if (!el) return;
    const range = el.scrollHeight - el.clientHeight;
    setMetrics({ size: Math.min(100, el.clientHeight / el.scrollHeight * 100), position: range > 0 ? el.scrollTop / range * 100 : 0 });
  }
  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (list.current) observer.observe(list.current);
    return () => observer.disconnect();
  }, [children]);
  function move(event: PointerEvent<HTMLDivElement>) {
    const el = list.current;
    if (!el) return;
    const track = event.currentTarget.getBoundingClientRect();
    const thumb = track.height * metrics.size / 100;
    const fraction = Math.max(0, Math.min(1, (event.clientY - track.top - thumb / 2) / Math.max(1, track.height - thumb)));
    el.scrollTop = fraction * (el.scrollHeight - el.clientHeight);
  }
  return <div className="filament-scroll-wrap">
    <div ref={list} id="filament-options" className="filament-options" role="group" aria-label="Resultados de filamentos" onScroll={measure}>{children}</div>
    {metrics.size < 100 && <div className="filament-scrollbar" role="scrollbar" aria-label="Desplazar filamentos" aria-controls="filament-options" aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(metrics.position)} tabIndex={0}
      onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); move(event); }}
      onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event); }}
      onKeyDown={event => {
        const el = list.current; if (!el) return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); el.scrollTop += event.key === 'ArrowDown' ? 72 : -72; }
        if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); el.scrollTop = event.key === 'Home' ? 0 : el.scrollHeight; }
      }}><span style={{ height: `${metrics.size}%`, top: `${metrics.position * (100 - metrics.size) / 100}%` }}/></div>}
  </div>;
}
