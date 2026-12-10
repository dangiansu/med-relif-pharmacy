/** Original mark: a rounded shield with a medical cross and a capsule accent. */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="mrp-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1c5bc0" />
          <stop offset="1" stopColor="#133a8a" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#mrp-g)" />
      <path d="M20 12h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#fff" />
      <rect x="27" y="29" width="14" height="7" rx="3.5" transform="rotate(-40 34 32.5)" fill="#22a9d6" stroke="#fff" strokeWidth="1.5" />
    </svg>
  );
}

export function Logo({ name, logoUrl }: { name: string; logoUrl?: string | null }) {
  const [first, ...rest] = name.split(" ");
  return (
    <span className="logo">
      {logoUrl ? <img src={logoUrl} alt="" width={40} height={40} className="logo-img" /> : <LogoMark />}
      <span className="logo-text">
        <strong>{first} {rest.slice(0, -1).join(" ")}</strong>
        <small>{rest.at(-1) ?? ""}</small>
      </span>
    </span>
  );
}
