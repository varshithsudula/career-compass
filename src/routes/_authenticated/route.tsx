import { useQueryClient } from "@tanstack/react-query";
import { Link, Outlet, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import {
  FileText,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  MessagesSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Target,
  TrendingUp,
  UserRound,
} from "lucide-react";
import { useState } from "react";

import { Brand, BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { user: { id: data.user.id, email: data.user.email ?? "" } };
  },
  component: AppShell,
});

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/resume", label: "Resume", icon: FileText },
  { to: "/match", label: "Job match", icon: Target },
  { to: "/gaps", label: "Skill gaps", icon: TrendingUp },
  { to: "/roadmap", label: "Roadmap", icon: Map },
  { to: "/interview", label: "Interview", icon: MessagesSquare },
  { to: "/profile", label: "Profile", icon: UserRound },
] as const;

/** The vertical list of links. `compact` shows icons only between the tablet and desktop widths. */
function NavLinks({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-3">
      {NAV.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          title={label}
          {...(onNavigate ? { onClick: onNavigate } : {})}
          className={cn(
            "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            compact && "justify-center lg:justify-start",
          )}
          activeProps={{ className: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" }}
        >
          <Icon className="size-4 shrink-0" />
          <span className={cn(compact && "sr-only lg:not-sr-only")}>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

function AppShell() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  // Tablet widths show an icon-only sidebar that this toggle widens; desktop is always wide.
  const [expanded, setExpanded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const compact = !expanded;

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[auto_minmax(0,1fr)]">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-sidebar px-4 py-3 md:hidden">
        <Link to="/dashboard" aria-label="SkillBridge dashboard">
          <Brand />
        </Link>
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-72 flex-col gap-0 bg-sidebar p-0">
            <SheetHeader className="px-5 py-4 text-left">
              <SheetTitle asChild>
                <div>
                  <Brand />
                </div>
              </SheetTitle>
              <SheetDescription className="sr-only">Main navigation</SheetDescription>
            </SheetHeader>
            <NavLinks onNavigate={() => setDrawerOpen(false)} />
            <div className="border-t p-4">
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              <Button variant="outline" size="sm" className="mt-2 w-full" onClick={handleSignOut}>
                <LogOut /> Sign out
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </header>

      <aside
        className={cn(
          "sticky top-0 hidden h-screen flex-col border-r bg-sidebar md:flex lg:w-60",
          compact ? "w-16" : "w-60",
        )}
      >
        <div className={cn("flex items-center px-4 py-4 lg:px-5", compact && "justify-center lg:justify-start")}>
          <Link to="/dashboard" aria-label="SkillBridge dashboard" className="inline-flex items-center gap-2">
            <BrandMark />
            <span className={cn("font-display text-xl font-bold tracking-tight", compact && "hidden lg:inline")}>
              SkillBridge
            </span>
          </Link>
        </div>
        <div className={cn("flex px-3 pb-2 lg:hidden", compact ? "justify-center" : "justify-end")}>
          <Button
            variant="ghost"
            size="icon"
            aria-label={compact ? "Expand menu" : "Collapse menu"}
            aria-expanded={!compact}
            onClick={() => setExpanded((open) => !open)}
          >
            {compact ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        </div>
        <NavLinks compact={compact} />
        <div className={cn("border-t p-4", compact && "px-3 lg:px-4")}>
          <p className={cn("truncate text-xs text-muted-foreground", compact && "hidden lg:block")}>{user.email}</p>
          <Button
            variant="outline"
            size="sm"
            title="Sign out"
            className={cn("w-full", compact ? "px-0 lg:mt-2 lg:px-3" : "mt-2")}
            onClick={handleSignOut}
          >
            <LogOut /> <span className={cn(compact && "sr-only lg:not-sr-only")}>Sign out</span>
          </Button>
        </div>
      </aside>

      <main className="mx-auto w-full min-w-0 max-w-5xl px-4 py-8 sm:px-8 lg:py-12">
        <Outlet />
      </main>
    </div>
  );
}
