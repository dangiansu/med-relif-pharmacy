export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="13" fill="#1c5bc0" />
      <path d="M20 12h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#fff" />
      <rect x="27" y="29" width="14" height="7" rx="3.5" transform="rotate(-40 34 32.5)" fill="#22a9d6" stroke="#fff" strokeWidth="1.5" />
    </svg>
  );
}
