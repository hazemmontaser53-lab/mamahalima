export function OrnamentDivider({
  tone = "gold",
  className = "",
}: {
  tone?: "gold" | "muted" | "light";
  className?: string;
}) {
  const lineColor =
    tone === "light"
      ? "bg-[#C5A66A]/35"
      : tone === "muted"
        ? "bg-[#DDD4C1]"
        : "bg-[#C5A66A]/45";
  const diamondColor =
    tone === "light"
      ? "border-[#C5A66A]/70 bg-[#C5A66A]/20"
      : tone === "muted"
        ? "border-[#C5A66A]/60"
        : "border-[#C5A66A]";

  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className={`h-px flex-1 max-w-[96px] ${lineColor}`} />
      <span className={`h-2 w-2 rotate-45 border ${diamondColor}`} />
      <span className={`h-1.5 w-1.5 rotate-45 border ${diamondColor}`} />
      <span className={`h-2 w-2 rotate-45 border ${diamondColor}`} />
      <span className={`h-px flex-1 max-w-[96px] ${lineColor}`} />
    </div>
  );
}
