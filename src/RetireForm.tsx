import { useState } from 'react';
import type { Command } from './domain';
import { WorkIcon } from './WorkIcons';

type Reason = Extract<Command, { type: 'retire' }>['reason'];

export function RetireForm({ lastActive, busy, cartBusy, cartError, onAddToCart, onRetire }: {
  lastActive: boolean;
  busy: boolean;
  cartBusy: boolean;
  cartError: string;
  onAddToCart: () => Promise<boolean>;
  onRetire: (reason: Reason) => Promise<void>;
}) {
  const [reason, setReason] = useState<Reason>('agotada');
  const [warning, setWarning] = useState(false);
  const [cartAdded, setCartAdded] = useState(false);
  const disabled = busy || cartBusy;
  return <form onSubmit={event => {
    event.preventDefault();
    if (reason === 'agotada' && lastActive) setWarning(true);
    else void onRetire(reason);
  }}>
    {!warning ? <>
      <p>Dejará de aparecer en Inventario y Mis bobinas. Conservaremos el filamento del catálogo, la muestra y el historial.</p>
      <label>Motivo<select name="reason" value={reason} onChange={event => { setReason(event.target.value as Reason); setWarning(false); }}><option value="agotada">Filamento agotado</option><option value="retirada manual">Otra retirada manual</option></select></label>
      <button className="primary" disabled={disabled}>Confirmar retirada</button>
    </> : <>
      <div className="stock-warning" role="alert"><strong>No quedan existencias</strong><p>Esta es la última bobina activa de este filamento. ¿Quieres añadir una unidad a la lista de la compra?</p></div>
      {cartError && <p className="error" role="alert">{cartError}</p>}
      <div className="retire-confirm-actions">
        <button type="button" className="primary" disabled={disabled} onClick={async () => { if (!cartAdded) { if (!await onAddToCart()) return; setCartAdded(true); } await onRetire('agotada'); }}><WorkIcon kind="cart"/>Añadir a la cesta y retirar</button>
        <button type="button" disabled={disabled} onClick={() => void onRetire('agotada')}><WorkIcon kind="check"/>Retirar sin añadir</button>
      </div>
    </>}
  </form>;
}
