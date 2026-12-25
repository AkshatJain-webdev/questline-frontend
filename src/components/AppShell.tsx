"use client";

import { usePathname } from "next/navigation";

import { AppSidebar } from "@/components/AppSidebar";
import { RunningTimerRedirect } from "@/components/RunningTimerRedirect";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // The login page stands alone, since the sidebar's requests need the token it asks for.
  if (pathname === "/login") return children;

  return (
    <>
      <RunningTimerRedirect />
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-12 items-center border-b px-3">
            <SidebarTrigger />
          </header>
          {children}
        </SidebarInset>
      </SidebarProvider>
    </>
  );
}
