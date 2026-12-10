import { cn } from "@/lib/utils";
import { STATUS_LABEL, type IntegrationStatus } from "@/services/types";

const TONE: Record<IntegrationStatus, string> = {
  not_configured: "border-border text-muted-foreground",
  awaiting_setup: "border-warning/50 text-warning",
  demo: "border-warning/50 text-warning",
  connected: "border-success/50 text-success",
};

export function StatusBadge({
  status,
  className,
}: {
  status: IntegrationStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "hud-label inline-flex shrink-0 items-center gap-1.5 rounded-sm border px-2 py-1",
        TONE[status],
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </span>
  );
}
