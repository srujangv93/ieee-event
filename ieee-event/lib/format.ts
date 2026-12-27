export function safeNextPath(next: string | null | undefined, fallback = "/events"): string {
  if (!next || typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function csvEscape(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 10) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "No time limit";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function isEventCurrentlyLive(
  status: string,
  endsAt: string | null | undefined,
): boolean {
  if (status !== "live") return false;
  if (!endsAt) return true;
  return new Date(endsAt).getTime() > Date.now();
}

export function statusMeta(status: string): {
  label: string;
  badgeClass: string;
  dotClass: string;
  pulse: boolean;
} {
  switch (status) {
    case "live":
      return {
        label: "Live",
        badgeClass: "border-emerald-400/30 bg-emerald-500/12 text-emerald-300",
        dotClass: "bg-emerald-400",
        pulse: true,
      };
    case "paused":
      return {
        label: "Paused",
        badgeClass: "border-amber-400/30 bg-amber-500/12 text-amber-300",
        dotClass: "bg-amber-400",
        pulse: false,
      };
    case "ended":
      return {
        label: "Ended",
        badgeClass: "border-rose-400/30 bg-rose-500/12 text-rose-300",
        dotClass: "bg-rose-400",
        pulse: false,
      };
    default:
      return {
        label: "Draft",
        badgeClass: "border-slate-400/30 bg-slate-500/15 text-slate-300",
        dotClass: "bg-slate-400",
        pulse: false,
      };
  }
}
