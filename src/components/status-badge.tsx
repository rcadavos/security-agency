import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  type ComplianceStatus,
} from "@/lib/compliance";

export function StatusBadge({
  status,
  className,
}: {
  status: ComplianceStatus;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", STATUS_BADGE_CLASSES[status], className)}
    >
      {STATUS_LABELS[status]}
    </Badge>
  );
}
