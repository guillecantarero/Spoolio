import { useState } from 'react';
import { BobinaIcono } from './BobinaIcono';
import { HeliceIcono } from './HeliceIcono';
import { SampleIcon } from './SampleIcon';
import { SaveIcon } from './SaveIcon';
import { TrashIcon } from './TrashIcon';
import { familyKey, finishes, finishLabels, uniqueFinishes, type Finish } from './finishes';
import type { Color, Distribution, Filament } from './domain';
import { canonicalBrand, orderedBrands } from './brands';

type Props = { value?: Filament; brands: string[]; busy: boolean; onSave: (filament: Filament) => void; onDelete?: () => void; hasAssociatedSpools?: boolean; profiles?: Filament[] };

export function FilamentForm({ value, brands, busy, onSave, onDelete, hasAssociatedSpools = false, profiles = [] }: Props) {
  const [colors, setColors] = useState<Color[]>(value?.colors ?? [{ hex: '#527E68', name: '' }]);
  const [distribution, setDistribution] = useState<Distribution>(value?.distribution ?? 'unicolor');
  const [translucent, setTranslucent] = useState(value?.translucent ?? false);
  const [sample, setSample] = useState(value?.sample ?? false);
  const [brand, setBrand] = useState(canonicalBrand(value?.brand ?? ''));
  const [material, setMaterial] = useState(value?.material ?? '');
  const [variant, setVariant] = useState(value?.variant ?? '');
  const [finish, setFinish] = useState<Finish | null>(uniqueFinishes(value?.finishes)[0] ?? null);
  const [finishColor, setFinishColor] = useState(value?.finishColor ?? (finish === 'sparkle' ? '#C0C0C0' : '#000000'));
  const family = !value ? profiles.find(profile => familyKey(profile.brand, profile.material, profile.variant) === familyKey(brand, material, variant)) : undefined;
  const selectedFinish = family ? uniqueFinishes(family.finishes)[0] ?? null : finish;
  const selectedFinishes = selectedFinish ? [selectedFinish] : [];
  const selectedTranslucent = family ? family.translucent : translucent;
  const selectedFinishColor = family ? family.finishColor ?? (selectedFinish === 'sparkle' ? '#C0C0C0' : '#000000') : finishColor;
  const visibleColors = distribution === 'unicolor' ? colors.slice(0, 1) : colors;
  const hexColors = visibleColors.map(color => color.hex);
  function chooseFinish(next: Finish) {
    if (finish === next) { setFinish(null); return; }
    setFinish(next);
    if (next === 'marble' && finish !== 'marble') setFinishColor('#000000');
    if (next === 'sparkle' && finish !== 'sparkle') setFinishColor('#C0C0C0');
  }
  function updateColor(index: number, patch: Partial<Color>) { setColors(colors.map((color, at) => at === index ? { ...color, ...patch } : color)); }
  return <form onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave({ id: value?.id ?? crypto.randomUUID(), brand, material, variant, name: String(data.get('name')), nameEn: String(data.get('nameEn')), distribution, colors: visibleColors, translucent: selectedTranslucent, finishes: selectedFinishes, finishColor: selectedFinish === 'marble' || selectedFinish === 'sparkle' ? selectedFinishColor : undefined, demoSet: value?.demoSet, sample });
  }}><fieldset disabled={busy}>
    <div className="form-grid"><label><span><span className="required-mark" aria-hidden="true">*</span>Marca</span><select name="brand" required value={brand} onChange={event => setBrand(event.target.value)}><option value="">Selecciona una marca</option>{orderedBrands([...brands, ...(value ? [value.brand] : [])]).map(name => <option key={name} value={name}>{name}</option>)}</select></label><label><span><span className="required-mark" aria-hidden="true">*</span>Material</span><input name="material" required maxLength={100} value={material} onChange={event => setMaterial(event.target.value)} placeholder="Ej. PLA"/></label></div>
    <div className="variant-sample-row"><label>Variante<input name="variant" maxLength={100} value={variant} onChange={event => setVariant(event.target.value)} placeholder="Basic, Matte, Silk…"/></label><div><span className="control-label">Muestra</span><button type="button" className={`sample-icon-toggle ${sample ? 'is-made' : ''}`} aria-label={sample ? 'Muestra hecha' : 'Muestra pendiente'} aria-pressed={sample} title={sample ? 'Muestra hecha' : 'Muestra pendiente'} onClick={() => setSample(!sample)}><SampleIcon made={sample}/></button></div></div>
    <label><span><span className="required-mark" aria-hidden="true">*</span>Nombre 🇪🇸</span><input name="name" required maxLength={120} defaultValue={value?.name} placeholder="Ej. Naranja"/></label>
    <label>Nombre 🇬🇧<input name="nameEn" maxLength={120} defaultValue={value?.nameEn} placeholder="Ej. Orange"/></label>
    <div className="filament-preview" aria-label="Previsualización del filamento"><BobinaIcono colores={hexColors} montadaEnCarrete translucido={selectedTranslucent} finishes={selectedFinishes} finishColor={selectedFinishColor} size={150}/><BobinaIcono colores={hexColors} montadaEnCarrete={false} translucido={selectedTranslucent} finishes={selectedFinishes} finishColor={selectedFinishColor} size={150}/></div>
    <div className="filament-appearance-controls"><div role="group" aria-label="Distribución del color" className="filament-distribution"><button type="button" aria-label="Color sólido" aria-pressed={distribution === 'unicolor'} onClick={() => setDistribution('unicolor')}><HeliceIcono colores={['#E89B52']} size={64}/><span>Sólido</span></button><button type="button" aria-label="Gradiente" aria-pressed={distribution !== 'unicolor'} onClick={() => setDistribution('gradiente')}><HeliceIcono colores={['#8862CF', '#E58DA8', '#EDC76B']} size={64}/><span>Gradiente</span></button></div></div>
    <div className="filament-colors"><span className="control-label">Colores</span>{visibleColors.map((color, index) => <div className="color-row" key={index}><input aria-label={`Selector de color ${index + 1}`} type="color" value={/^#[0-9a-f]{6}$/i.test(color.hex) ? color.hex : '#000000'} onChange={event => updateColor(index, { hex: event.target.value })}/><label><span className="sr-only">Hexadecimal {index + 1}</span><input aria-label={`Hexadecimal ${index + 1}`} required pattern="#[0-9a-fA-F]{6}" value={color.hex} onChange={event => updateColor(index, { hex: event.target.value })}/></label>{distribution !== 'unicolor' && <button type="button" aria-label={`Subir color ${index + 1}`} disabled={index === 0} onClick={() => { const copy = [...colors]; [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]]; setColors(copy); }}><svg className="color-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button>}<button type="button" aria-label={`Eliminar color ${index + 1}`} disabled={visibleColors.length === 1} onClick={() => setColors(colors.filter((_, at) => at !== index))}><svg className="color-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>)}{distribution !== 'unicolor' && <button type="button" onClick={() => setColors([...colors, { hex: '#D796A4', name: '' }])}>＋ Añadir color</button>}</div>
    <div className="translucency-control"><span className="control-label">Transparencia</span><button type="button" className="finish-option" aria-label="Translúcido" aria-pressed={selectedTranslucent} disabled={!!family} onClick={() => setTranslucent(!translucent)}><HeliceIcono colores={hexColors} translucido size={58} finishes={[]}/><span>Translúcido</span></button></div>
    <div className="finish-picker"><span className="control-label">Acabados</span><div className="finish-options" role="group" aria-label="Acabados del filamento">{finishes.map(option => <button type="button" key={option} className="finish-option" aria-label={finishLabels[option]} aria-pressed={selectedFinish === option} disabled={!!family} onClick={() => chooseFinish(option)}><HeliceIcono colores={hexColors} size={58} finishes={[option]} finishColor={option === selectedFinish ? selectedFinishColor : undefined}/><span>{finishLabels[option]}</span></button>)}</div>{(selectedFinish === 'marble' || selectedFinish === 'sparkle') && <label className="finish-color-field">Color de {selectedFinish === 'marble' ? 'las vetas del mármol' : 'los destellos Sparkle'}<span><input type="color" aria-label="Elegir color del acabado" value={selectedFinishColor} disabled={!!family} onChange={event => setFinishColor(event.target.value)}/><input aria-label="Hexadecimal del acabado" value={selectedFinishColor} disabled={!!family} pattern="#[0-9a-fA-F]{6}" onChange={event => setFinishColor(event.target.value)}/></span></label>}{family && <p className="fine">Estos acabados los comparte la familia {family.brand} · {family.material} {family.variant}. Edítalos desde un filamento de esa familia.</p>}</div>
    <div className="actions form-actions filament-form-actions">{onDelete && <button type="button" className={`delete-icon-button ${hasAssociatedSpools ? 'is-unavailable' : ''}`} aria-label="Eliminar filamento" title={hasAssociatedSpools ? 'Tiene bobinas asociadas' : 'Eliminar filamento'} onClick={() => { if (hasAssociatedSpools) { window.alert('Este filamento tiene bobinas asociadas y no se puede eliminar.'); return; } if (window.confirm('¿Eliminar este filamento del catálogo?')) onDelete(); }}><TrashIcon/></button>}<button className="save-icon-button" aria-label="Guardar filamento" title="Guardar filamento"><SaveIcon/></button></div>
  </fieldset></form>;
}
