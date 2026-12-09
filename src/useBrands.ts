import { useCallback, useEffect, useState } from 'react';
import { initialBrands, type BrandState } from './brands';
import type { Repository } from './repository';

export function useBrands(repository: Repository, actor: string) {
  const [data, setData] = useState<BrandState>({ brands: [...initialBrands], canManage: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    if (!actor || !repository.readBrands) return;
    try { setData(await repository.readBrands(actor)); setError(''); }
    catch (cause) { setError((cause as Error).message); }
  }, [repository, actor]);
  useEffect(() => { void refresh(); }, [refresh]);
  const add = async (name: string) => {
    if (!repository.addBrand) return false;
    setBusy(true);
    try { setData(await repository.addBrand(name, actor)); setError(''); return true; }
    catch (cause) { setError((cause as Error).message); return false; }
    finally { setBusy(false); }
  };
  return { data, error, busy, add, refresh };
}
