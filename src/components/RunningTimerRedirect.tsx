"use client";

import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { getActiveWorkSession } from "@/lib/api";

// While a timer runs, every page leads back to it, so a reload on a phone lands there too.
export function RunningTimerRedirect() {
  const pathname = usePathname();
  const router = useRouter();
  const activeWorkSession = useQuery({
    queryKey: ["active-work-session"],
    queryFn: getActiveWorkSession,
  });
  const hasRunningTimer = Boolean(activeWorkSession.data);

  useEffect(() => {
    if (hasRunningTimer && pathname !== "/work-session") router.replace("/work-session");
  }, [hasRunningTimer, pathname, router]);

  return null;
}
