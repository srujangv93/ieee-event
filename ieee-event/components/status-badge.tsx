import { statusMeta } from "@/lib/format";

export function StatusBadge({
  status,
  size = "sm",
}: {
  status: string;
  size?: "xs" | "sm" | "md";
}) {
  const meta = statusMeta(status);
  const sizeClass =
    size === "xs"
      ? "px-2 py-0.5 text-[10px]"
      : size === "md"
        ? "px-3.5 py-1.5 text-xs"
        : "px-2.5 py-1 text-[11px]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono font-semibold uppercase tracking-wider ${sizeClass} ${meta.badgeClass}`}
    >
      <span className="relative flex h-2 w-2">
        {meta.pulse && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${meta.dotClass}`}
          />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${meta.dotClass}`} />
      </span>
      {meta.label}
    </span>
  );
}
