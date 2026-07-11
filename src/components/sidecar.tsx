"use client";

import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

/**
 * Sidecar — the app's standard popup modal: a right-side panel built on the
 * accessible Sheet/Dialog primitives (focus trap, Esc to close, labelled title).
 *
 * Controlled (`open` / `onOpenChange`) and/or uncontrolled via a `trigger`
 * element. Provide `title` (required for accessibility); `description` and
 * `footer` are optional. Body content scrolls; header/footer stay pinned.
 */
export function Sidecar({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  footer,
  contentClassName,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactElement;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  contentClassName?: string;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {trigger ? <SheetTrigger render={trigger} /> : null}
      <SheetContent
        side="right"
        className={cn(
          "flex w-full flex-col gap-0 p-0 sm:max-w-md",
          contentClassName,
        )}
      >
        <SheetHeader className="border-b p-4 pr-12">
          <SheetTitle>{title}</SheetTitle>
          {description ? <SheetDescription>{description}</SheetDescription> : null}
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        {footer ? <SheetFooter className="border-t p-4">{footer}</SheetFooter> : null}
      </SheetContent>
    </Sheet>
  );
}
