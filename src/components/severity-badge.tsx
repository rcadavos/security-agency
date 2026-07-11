import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  INCIDENT_SEVERITY_BADGE_CLASSES,
  INCIDENT_SEVERITY_LABELS,
  type IncidentSeverity,
} from "@/lib/constants";

export function SeverityBadge({
  severity,
  className,
}: {
  severity: IncidentSeverity;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", INCIDENT_SEVERITY_BADGE_CLASSES[severity], className)}
    >
      {INCIDENT_SEVERITY_LABELS[severity]}
    </Badge>
  );
}
