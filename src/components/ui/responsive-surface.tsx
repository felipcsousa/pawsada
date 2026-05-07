"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";

type ResponsiveSurfaceProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  /** Desktop variant: "dialog" (centered modal) or "sheet" (side panel). Defaults to "dialog". */
  desktopVariant?: "dialog" | "sheet";
};

/**
 * Responsive surface that renders a Drawer on mobile and either a Dialog
 * or Sheet on desktop, with consistent header, scrollable body, and footer.
 *
 * - Dialog variant (default): mobile gets a flex-column Drawer with sticky
 *   header, scrollable body, and sticky footer; desktop gets a centered Dialog.
 * - Sheet variant: mobile gets a scrollable Drawer with header and content;
 *   desktop gets a side Sheet.
 */
function ResponsiveSurface({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
  desktopVariant = "dialog",
}: ResponsiveSurfaceProps) {
  const isMobile = useIsMobile();
  const hasHeader = Boolean(title || description);

  if (isMobile) {
    if (desktopVariant === "sheet") {
      return (
        <Drawer open={open} onOpenChange={onOpenChange}>
          <DrawerContent className={cn("max-h-[90vh] flex flex-col", className)}>
            {hasHeader && (
              <DrawerHeader className="px-6 pt-6 pb-2 shrink-0 text-left">
                {title && <DrawerTitle>{title}</DrawerTitle>}
                {description && (
                  <DrawerDescription>{description}</DrawerDescription>
                )}
              </DrawerHeader>
            )}
            <div className="flex-1 overflow-y-auto px-6 pb-6">{children}</div>
            {footer && (
              <DrawerFooter className="border-t border-ink-100 px-6 py-4 shrink-0 gap-2">
                {footer}
              </DrawerFooter>
            )}
          </DrawerContent>
        </Drawer>
      );
    }

    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className={cn("max-h-[90vh] rounded-t-3xl flex flex-col", className)}>
          {hasHeader && (
            <DrawerHeader className="px-6 pt-6 pb-2 shrink-0 text-left">
              {title && <DrawerTitle>{title}</DrawerTitle>}
              {description && (
                <DrawerDescription>{description}</DrawerDescription>
              )}
            </DrawerHeader>
          )}
          <div className="flex-1 overflow-y-auto px-6 pb-6">{children}</div>
          {footer && (
            <DrawerFooter className="border-t border-ink-100 px-6 py-4 shrink-0 gap-2">
              {footer}
            </DrawerFooter>
          )}
        </DrawerContent>
      </Drawer>
    );
  }

  if (desktopVariant === "sheet") {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          data-side="right"
          className={cn("w-full sm:max-w-md flex flex-col", className)}
        >
          {hasHeader && (
            <SheetHeader className="shrink-0 mb-6">
              {title && <SheetTitle>{title}</SheetTitle>}
              {description && (
                <SheetDescription>{description}</SheetDescription>
              )}
            </SheetHeader>
          )}
          <div className="flex-1 overflow-y-auto">{children}</div>
          {footer && (
            <SheetFooter className="border-t border-ink-100 px-6 py-4 shrink-0 gap-2">
              {footer}
            </SheetFooter>
          )}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("rounded-2xl", className)}>
        {hasHeader && (
          <DialogHeader>
            {title && <DialogTitle>{title}</DialogTitle>}
            {description && (
              <DialogDescription>{description}</DialogDescription>
            )}
          </DialogHeader>
        )}
        {children}
        {footer && <DialogFooter className="gap-2 pt-2">{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}

export { ResponsiveSurface };
export type { ResponsiveSurfaceProps };
