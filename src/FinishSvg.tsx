import { useId, useMemo } from 'react';
import type { Finish } from './finishes';
import bobinaSource from './assets/bobina-acabados.svg?raw';
import espiralSource from './assets/espiral-acabados.svg?raw';

type Props = { kind: 'bobina' | 'espiral'; colors: readonly string[]; finishes?: readonly Finish[]; finishColor?: string; translucent?: boolean; mounted?: boolean; size: number | string; decorative?: boolean; label?: string; className?: string };

const sparklePoints = [[64, 52], [104, 45], [151, 59], [179, 78], [78, 93], [133, 99], [166, 119], [59, 137], [101, 151], [146, 160], [183, 174], [84, 187], [125, 196]];

function layerMarkup(kind: Props['kind'], finish: Finish | undefined) {
  if (!finish) return { pattern: '', replacement: '' };
  const area = kind === 'bobina' ? 'x="50" y="39" width="136" height="144"' : 'width="240" height="240"';
  if (finish === 'cf' || finish === 'gf' || finish === 'wood') {
    const strokes = finish === 'cf'
      ? '<path d="M5 8l4-2M22 4l3 2M38 12l-4 3M12 24l5 2M29 22l4-3M43 32l-5 3M7 43l3-4M25 42l5 2M42 47l3-3"/>'
      : finish === 'gf'
        ? '<path d="M2 7l12 5M19 3l12 6M37 9l10 5M5 26l13-5M22 28l15-7M41 25l9-4M2 43l14 5M22 39l14 7M41 42l10 5"/>'
        : '<path d="M-5 8C8 2 17 14 30 8S48 6 55 10M-5 21C9 15 18 27 30 20S46 18 55 22M-5 34C8 28 20 40 31 33S45 30 55 35M-5 47C10 41 18 53 31 46S48 43 55 48"/>';
    const stroke = finish === 'cf' ? '#454B52' : finish === 'gf' ? '#8C9DA6' : '#9A7049';
    const width = finish === 'cf' ? '1.8' : finish === 'gf' ? '1.65' : '2.1';
    const pattern = `<pattern id="finish-texture" width="50" height="50" patternUnits="userSpaceOnUse" patternTransform="${finish === 'cf' ? 'rotate(-8)' : finish === 'gf' ? 'rotate(15)' : ''}"><g fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" opacity=".9">${strokes}</g></pattern>`;
    return { pattern, replacement: `<rect ${area} fill="url(#finish-texture)"/>` };
  }
  if (finish === 'sparkle') {
    const stars = sparklePoints.map(([x, y], index) => {
      const radius = index % 3 === 0 ? 5 : 3.5;
      return `<path d="M${x} ${y - radius}Q${x + 1} ${y - 1} ${x + radius} ${y}Q${x + 1} ${y + 1} ${x} ${y + radius}Q${x - 1} ${y + 1} ${x - radius} ${y}Q${x - 1} ${y - 1} ${x} ${y - radius}Z" fill="var(--finish-mote-color)"/>`;
    }).join('');
    return { pattern: '', replacement: stars };
  }
  if (finish === 'marble') {
    const veins = '<path d="M52 72C67 67 72 78 87 75S105 65 116 69 132 79 149 73 170 67 189 74M47 132C67 126 78 139 94 135S118 123 135 130 163 140 188 130M54 174C75 169 89 180 109 173S144 167 162 178 180 179 192 172" fill="none" stroke="var(--finish-mote-color)" stroke-width="2.6" stroke-linecap="round" opacity=".85"/><path d="M69 83l-8 9M138 130l10-10M116 174l8 9" fill="none" stroke="var(--finish-mote-color)" stroke-width="1.5" opacity=".6"/>';
    return { pattern: '', replacement: veins };
  }
  return { pattern: '', replacement: '' };
}

export function FinishSvg({ kind, colors, finishes = [], finishColor, translucent = false, mounted = true, size, decorative = true, label, className = '' }: Props) {
  const instance = useId().replace(/[^a-zA-Z0-9]/g, '');
  const markup = useMemo(() => {
    const safeColors = (colors.length ? colors : ['#92979E']).map(color => /^#[0-9a-f]{6}$/i.test(color) ? color : '#92979E');
    const stops = safeColors.map((color, index) => `<stop offset="${safeColors.length === 1 ? 0 : index / (safeColors.length - 1)}" stop-color="${color}"/>`).join('');
    const gradient = kind === 'bobina' ? 'filament-color' : 'material';
    const moteColor = /^#[0-9a-f]{6}$/i.test(finishColor ?? '') ? finishColor : finishes.includes('sparkle') ? '#C0C0C0' : '#000000';
    const selected = finishes[0];
    const layer = layerMarkup(kind, selected);
    let svg = (kind === 'bobina' ? bobinaSource : espiralSource)
      .replace(/<style>[\s\S]*?<\/style>/, block => block.replace(/\[data-acabado="([a-z]+)"\]/g, '[data-acabados~="$1"]').replace(/(\[data-acabados~="(?:marble|sparkle)"\] \.(?:bobina|espiral)-motas \{[^}]*?fill:) (?:black|white);/g, '$1 var(--finish-mote-color);'))
      .replace(/data-acabado="[a-z]+"/, `data-acabados="${finishes.join(' ')}"`)
      .replace('<svg ', `<svg style="--finish-mote-color:${moteColor}" `)
      .replace(/data-translucido="(?:true|false)"/, `data-translucido="${translucent}"`)
      .replace(/data-montada="(?:true|false)"/, `data-montada="${mounted}"`)
      .replace(new RegExp(`(<linearGradient id="${gradient}"[^>]*>)[\\s\\S]*?(<\\/linearGradient>)`), `$1${stops}$2`)
      .replace('</defs>', `${layer.pattern}</defs>`);
    if (selected === 'cf' || selected === 'gf' || selected === 'wood') svg = svg.replace(/(<g id="acabado-fibras"[^>]*>)[\s\S]*?(<\/g>)/, (_match, open: string, close: string) => open + layer.replacement + close);
    if (selected === 'marble' || selected === 'sparkle') svg = svg.replace(/(<g id="acabado-motas"[^>]*>)[\s\S]*?(<\/g>)/, (_match, open: string, close: string) => open + layer.replacement + close);
    svg = svg
      .replace(/\bid="([^"]+)"/g, (_match, id: string) => `id="${instance}-${id}"`)
      .replace(/url\(#([^)]*)\)/g, (_match, id: string) => `url(#${instance}-${id})`)
      .replace(/\bhref="#([^"]+)"/g, (_match, id: string) => `href="#${instance}-${id}"`)
      .replace(/aria-labelledby="([^"]+)"/g, (_match, id: string) => `aria-labelledby="${instance}-${id}"`)
      .replace('<svg ', '<svg width="100%" height="100%" ');
    return svg;
  }, [kind, colors.join(','), finishes.join(','), finishColor, translucent, mounted, instance]);
  return <span className={className} style={{ display: 'inline-block', width: kind === 'bobina' ? `min(100%, ${size}px)` : size, height: kind === 'bobina' ? 'auto' : size, aspectRatio: kind === 'bobina' ? '1 / 1' : undefined, flexShrink: 0 }} role={decorative ? undefined : 'img'} aria-hidden={decorative || undefined} aria-label={decorative ? undefined : label} dangerouslySetInnerHTML={{ __html: markup }}/>
}
