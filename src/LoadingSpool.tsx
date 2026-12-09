import { useEffect, useState } from 'react';
import { BobinaIcono } from './BobinaIcono';
import './LoadingSpool.css';

const colors = ['#40a3ff', '#40ce70', '#ffad40', '#fa6565'];

export function LoadingSpool({ message = 'Cargando inventario…' }: { message?: string }) {
  const [colorIndex, setColorIndex] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setColorIndex(index => (index + 1) % colors.length), 700);
    return () => window.clearInterval(timer);
  }, []);
  return <div className="loading-spool-screen" role="status" aria-live="polite">
    <div className="loading-spool-art" aria-hidden="true">
      <BobinaIcono colores={[colors[colorIndex]]} size={164} decorative/>
    </div>
    <div className="wordmark">◉ spoolio</div>
    <p>{message}</p>
  </div>;
}
