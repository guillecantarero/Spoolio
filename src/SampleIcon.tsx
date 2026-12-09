export function SampleIcon({ made }: { made: boolean }) {
  return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="6" y="7" width="36" height="34" rx="3"/><path d="M12 15h24M12 21h16"/>{made ? <path d="m17 31 5 5 10-11"/> : <path d="M18 32h12"/>}</svg>;
}
