/** A tiny index card: the red line and two rules. */
export function Logo() {
  return (
    <svg viewBox="0 0 24 18" className="h-4.5 w-6" aria-hidden="true">
      <rect x="0.75" y="0.75" width="22.5" height="16.5" rx="2.25" className="fill-card stroke-primary" strokeWidth="1.5" />
      <path d="M1.5 5.5h21" className="stroke-margin-line" strokeWidth="1.5" />
      <path d="M5 9.5h14M5 13h9" className="stroke-primary" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
