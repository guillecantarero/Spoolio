import { useState } from 'react';
import type { useBrands } from './useBrands';

export function BrandSettings({ brands }: { brands: ReturnType<typeof useBrands> }) {
  const [name, setName] = useState('');
  return <section className="panel"><h2>Marcas</h2><p className="fine">Todos los perfiles seleccionan marcas de esta lista.</p>
    <div className="brand-list">{brands.data.brands.map(brand => <span className="brand-chip" key={brand}>{brand}</span>)}</div>
    {brands.error && <p className="error" role="alert">{brands.error}</p>}
    {brands.data.canManage && <form onSubmit={async event => { event.preventDefault(); if (await brands.add(name)) setName(''); }}><label>Nueva marca<input required maxLength={100} value={name} onChange={event => setName(event.target.value)} placeholder="Nombre de la marca"/></label><button className="primary" disabled={brands.busy}>Añadir marca</button></form>}
  </section>;
}
