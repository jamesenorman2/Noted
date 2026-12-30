/** The app's symbol (same drawing as the icon, tools/make-icons.mjs), in the current text colour. */
export function AppMark({ size = '1.1em' }: { size?: string }) {
  return (
    <svg className="app-mark" width={size} height={size} viewBox="96 80 328 352" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round">
      <rect x="144" y="96" width="264" height="320" rx="24" />
      <path d="M 112 152 H 176 M 112 222 H 176 M 112 290 H 176 M 112 360 H 176" />
      <path d="M 220 182 H 356 M 220 256 H 356 M 220 330 H 302" />
    </svg>
  );
}
