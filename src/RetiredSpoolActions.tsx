import { useState } from 'react';
import type { Spool } from './domain';
import { TrashIcon } from './TrashIcon';

export function RetiredSpoolActions({ spool, busy, onRestore, onDelete }: {
  spool: Spool; busy: boolean; onRestore: () => Promise<boolean>; onDelete: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  return <section className="retired-spool-actions">
    <div className="notice">Unidad retirada · {spool.reason} · {new Date(spool.retiredAt!).toLocaleDateString('es-ES')}. Su historial se conserva.</div>
    {confirming ? <div className="panel" role="group" aria-label="Confirmar eliminación definitiva">
      <h3>Eliminar definitivamente esta bobina</h3>
      <p>Se borrarán la unidad {spool.id.slice(0, 8)} y todo su historial. Sus etiquetas NFC quedarán libres. No podrás recuperarla. El filamento del catálogo y su muestra se conservan.</p>
      <div className="actions"><button disabled={busy} onClick={() => setConfirming(false)}>Cancelar eliminación</button><button className="danger" disabled={busy} onClick={() => void onDelete()}>Eliminar definitivamente</button></div>
    </div> : <><p className="fine">Recuperar la devuelve al servicio con su ubicación y cantidad anteriores. Podrás corregirlas en la ficha.</p>
      <div className="actions"><button className="primary" disabled={busy} onClick={() => void onRestore()}>Recuperar bobina</button><button className="retired-delete" disabled={busy} onClick={() => setConfirming(true)}><TrashIcon/>Eliminar bobina</button></div>
    </>}
  </section>;
}
