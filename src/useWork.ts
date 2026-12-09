import { useEffect, useRef, useState } from 'react';
import type { Repository } from './repository';
import type { WorkCommand, WorkState } from './work';

export function useWork(repository: Repository, actor: string) {
  const [data, setData] = useState<WorkState | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const live = useRef(true);
  const running = useRef(false);
  const saving = useRef(false);
  async function refresh() {
    if (running.current || saving.current) return;
    running.current = true;
    try { if (!repository.readWork) throw new Error('Esta conexión no admite pedidos y compras.'); const next = await repository.readWork(); if (live.current) { setData(next); setError(''); } }
    catch (e) { if (live.current) { setError((e as Error).message); setData(null); } }
    finally { running.current = false; }
  }
  useEffect(() => {
    live.current = true; void refresh();
    const interval = window.setInterval(() => { if (!document.hidden) void refresh(); }, 15000);
    const update = () => void refresh();
    window.addEventListener('focus', update); window.addEventListener('storage', update);
    return () => { live.current = false; clearInterval(interval); window.removeEventListener('focus', update); window.removeEventListener('storage', update); };
  }, [repository, actor]);
  async function save(command: WorkCommand) {
    if (saving.current) return false;
    saving.current = true; setBusy(true); setError('');
    try { if (!repository.saveWork) throw new Error('No se puede guardar en esta conexión.'); const next = await repository.saveWork(command, actor); if (live.current) setData(next); return true; }
    catch (e) {
      // Reload the authoritative records after conflicts without replacing the open draft.
      try { const latest = await repository.readWork?.(); if (live.current && latest) setData(latest); }
      catch { if (live.current) setData(null); }
      if (live.current) setError((e as Error).message);
      return false;
    }
    finally { saving.current = false; if (live.current) setBusy(false); }
  }
  return { data, error, busy, save, refresh };
}
