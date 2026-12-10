export const fmtDate = (s: string) =>
  new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export function timeAgo(s: string) {
  const sec = Math.floor((Date.now() - new Date(s).getTime()) / 1000);
  if (sec < 60) return "just now";
  if (sec < 3600) return `${Math.floor(sec / 60)} min ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} h ago`;
  if (sec < 7 * 86400) return `${Math.floor(sec / 86400)} d ago`;
  return new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export const displayMobile = (m: string) => `+91 ${m.slice(0, 5)} ${m.slice(5)}`;
export const sourceLabel = (s: string | null) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "Direct");
