import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  DDO_STATUS_BADGE_CLASSES,
  DDO_STATUS_LABELS,
  type DdoStatus,
} from "@/lib/constants";

export function DdoStatusBadge({
  status,
  className,
}: {
  status: DdoStatus;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", DDO_STATUS_BADGE_CLASSES[status], className)}
    >
      {DDO_STATUS_LABELS[status]}
    </Badge>
  );
}
