export function TraceWiseLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        width="32"
        height="32"
        rx="8"
        style={{ fill: "var(--accent-primary)" }}
      />
      <path
        d="M8 10.5C11.5 10.5 14 13.5 16 17C18 20.5 20.5 22 24 22"
        style={{ stroke: "var(--accent-primary-fg)" }}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M8 22C11.5 22 14 19 16 15.5C18 12 20.5 10.5 24 10.5"
        style={{ stroke: "var(--accent-primary-fg)", opacity: 0.65 }}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle
        cx="16"
        cy="16.2"
        r="2.4"
        style={{ fill: "var(--accent-primary-fg)" }}
      />
    </svg>
  );
}
