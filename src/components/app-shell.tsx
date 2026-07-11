"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Building2,
  MapPin,
  ClipboardList,
  TriangleAlert,
  Menu,
  ShieldCheck,
  LogOut,
  PanelLeft,
  PanelLeftClose,
  ChevronsUpDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/app/(auth)/actions";
import type { PlatformRole } from "@/lib/constants";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/guards", label: "Guards", icon: Users },
  { href: "/clients", label: "Clients", icon: Building2 },
  { href: "/posts", label: "Posts", icon: MapPin },
  { href: "/ddo", label: "Duty Orders", icon: ClipboardList },
  { href: "/incidents", label: "Incidents", icon: TriangleAlert },
] as const;

const COLLAPSE_KEY = "bantay:sidebar-collapsed";
const COLLAPSE_EVENT = "bantay:sidebar-toggle";

// Read the desktop collapse preference from localStorage as an external store —
// SSR-safe (server snapshot = false) and avoids a setState-in-effect.
function subscribeCollapsed(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(COLLAPSE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(COLLAPSE_EVENT, onChange);
  };
}
const getCollapsedSnapshot = () => localStorage.getItem(COLLAPSE_KEY) === "1";
const getCollapsedServerSnapshot = () => false;

function AgencyMark({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <span className={cn("flex items-center gap-2 font-bold tracking-tight", className)}>
      <ShieldCheck className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="truncate">{name}</span>
    </span>
  );
}

function NavLinks({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-1 p-2">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={collapsed ? label : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              collapsed && "justify-center px-0",
              active
                ? "bg-accent text-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            {!collapsed ? label : null}
          </Link>
        );
      })}
    </nav>
  );
}

function Avatar({ label }: { label: string }) {
  const initial = (label.trim()[0] ?? "?").toUpperCase();
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
      {initial}
    </span>
  );
}

function ProfileMenu({
  email,
  role,
  expanded,
  side,
}: {
  email: string | null;
  role: PlatformRole;
  expanded: boolean;
  side: "top" | "bottom";
}) {
  const [, startTransition] = useTransition();
  const roleLabel = role === "superadmin" ? "Superadmin" : "Agency Owner";
  const display = email ?? "Account";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label="Account menu"
            className={cn(
              "flex items-center gap-2 rounded-md p-1.5 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              // Fill width only in the sidebar; stay avatar-sized in the mobile top bar.
              expanded ? "w-full text-left" : "size-10 justify-center",
            )}
          />
        }
      >
        <Avatar label={display} />
        {expanded ? (
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{display}</span>
            <span className="truncate text-xs text-muted-foreground">
              {roleLabel}
            </span>
          </span>
        ) : null}
        {expanded ? (
          <ChevronsUpDown
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden
          />
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={side}
        align={side === "bottom" ? "end" : "start"}
        className="w-56"
      >
        <DropdownMenuLabel>
          <span className="block truncate font-medium">{display}</span>
          <span className="block text-xs font-normal text-muted-foreground">
            {roleLabel}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => startTransition(() => void signOut())}
        >
          <LogOut className="size-4" aria-hidden />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({
  agencyName,
  email,
  role,
  children,
}: {
  agencyName: string;
  email: string | null;
  role: PlatformRole;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = useSyncExternalStore(
    subscribeCollapsed,
    getCollapsedSnapshot,
    getCollapsedServerSnapshot,
  );

  const toggleCollapsed = () => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? "0" : "1");
    window.dispatchEvent(new Event(COLLAPSE_EVENT));
  };

  return (
    <div className="flex min-h-dvh">
      {/* Desktop collapsible sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r bg-sidebar transition-[width] duration-200 md:flex",
          collapsed ? "md:w-[4.5rem]" : "md:w-60",
        )}
      >
        <div className="flex h-14 items-center gap-2 border-b px-3">
          {collapsed ? (
            <Button
              variant="ghost"
              size="icon-sm"
              className="mx-auto"
              onClick={toggleCollapsed}
              aria-label="Expand sidebar"
            >
              <PanelLeft className="size-4" aria-hidden />
            </Button>
          ) : (
            <>
              <AgencyMark name={agencyName} className="min-w-0 flex-1 text-sm" />
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={toggleCollapsed}
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="size-4" aria-hidden />
              </Button>
            </>
          )}
        </div>

        <NavLinks collapsed={collapsed} />

        <div className="mt-auto border-t p-2">
          <ProfileMenu email={email} role={role} expanded={!collapsed} side="top" />
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="flex h-14 items-center justify-between gap-3 border-b bg-card/80 px-4 backdrop-blur md:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Open navigation menu"
                  />
                }
              >
                <Menu className="size-5" aria-hidden />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SheetHeader className="border-b p-4">
                  <SheetTitle>
                    <AgencyMark name={agencyName} className="text-base" />
                  </SheetTitle>
                </SheetHeader>
                <NavLinks onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>
            <AgencyMark name={agencyName} className="min-w-0 text-sm" />
          </div>
          <ProfileMenu email={email} role={role} expanded={false} side="bottom" />
        </header>

        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
