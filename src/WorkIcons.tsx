export function WorkIcon({ kind }: { kind: 'orders' | 'cart' | 'settings' | 'missing' | 'calculator' | 'plus' | 'check' }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'orders' && <><path d="m3 7 9-4 9 4v13H3ZM3 7l9 4 9-4M12 11v9M7 5l9 4"/></>}
    {kind === 'cart' && <><path d="M2 3h3l3 13h11l3-9H6M9 11h10"/><circle cx="9" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></>}
    {kind === 'settings' && <><path d="m9 3-.5 2-2 1-2-.5-2 3.5L4 10.5v3L2.5 15l2 3.5 2-.5 2 1 .5 2h4l.5-2 2-1 2 .5 2-3.5-1.5-1.5v-3L20 9l-2-3.5-2 .5-2-1-.5-2Z"/><circle cx="11.2" cy="12" r="3"/></>}
    {kind === 'missing' && <><path d="M10 19a8 8 0 1 1 9-9M10 15a4 4 0 1 1 5-5"/><rect x="8" y="8" width="4" height="4" rx=".5"/><path className="nfc-missing-cross" d="m16 16 6 6m0-6-6 6"/></>}
    {kind === 'calculator' && <><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8v4H8ZM8 14h1m6 0h1m-8 4h1m6 0h1"/></>}
    {kind === 'plus' && <path d="M12 4v16M4 12h16"/>}
    {kind === 'check' && <path d="m4 12 5 5L20 6"/>}
  </svg>;
}
