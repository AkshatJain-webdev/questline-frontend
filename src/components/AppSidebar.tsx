"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Briefcase,
  ChartColumn,
  Compass,
  GitPullRequestArrow,
  LogOut,
  Settings,
  Sun,
  Target,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { hasApiToken, listChangesets, logOut } from "@/lib/api";

// The token only changes with a full page load, so there's nothing to listen for.
function subscribeToNothing() {
  return () => {};
}

export function AppSidebar() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const changesets = useQuery({ queryKey: ["changesets"], queryFn: listChangesets });
  const pendingCount =
    changesets.data?.filter((changeset) => changeset.status === "pending").length ?? 0;
  const isLoggedIn = useSyncExternalStore(subscribeToNothing, hasApiToken, () => false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="Questline">
              <Link href="/" onClick={() => setOpenMobile(false)}>
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Compass className="size-4" />
                </span>
                <span className="font-semibold">Questline</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/"} tooltip="Today">
                <Link href="/" onClick={() => setOpenMobile(false)}>
                  <Sun />
                  <span>Today</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname.startsWith("/goals")} tooltip="Goals">
                <Link href="/goals" onClick={() => setOpenMobile(false)}>
                  <Target />
                  <span>Goals</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname.startsWith("/changesets")}
                tooltip="Changesets"
              >
                <Link href="/changesets" onClick={() => setOpenMobile(false)}>
                  <GitPullRequestArrow />
                  <span>Changesets</span>
                </Link>
              </SidebarMenuButton>
              {pendingCount > 0 && <SidebarMenuBadge>{pendingCount}</SidebarMenuBadge>}
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/stats"} tooltip="Stats">
                <Link href="/stats" onClick={() => setOpenMobile(false)}>
                  <ChartColumn />
                  <span>Stats</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname.startsWith("/interviews")}
                tooltip="Interviews"
              >
                <Link href="/interviews" onClick={() => setOpenMobile(false)}>
                  <Briefcase />
                  <span>Interviews</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={pathname === "/settings"} tooltip="Settings">
              <Link href="/settings" onClick={() => setOpenMobile(false)}>
                <Settings />
                <span>Settings</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {isLoggedIn && (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Log out" onClick={logOut}>
                <LogOut />
                <span>Log out</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        )}
        <ThemeSwitcher />
      </SidebarFooter>
    </Sidebar>
  );
}
