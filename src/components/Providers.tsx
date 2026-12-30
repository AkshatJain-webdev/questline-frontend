"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { useEffect, useState } from "react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { LOGIN_TOKEN_KEY } from "@/lib/api";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  // Another tab logged in or out, so this one may be showing someone else's cached data.
  useEffect(() => {
    function reloadOnLoginChange(event: StorageEvent) {
      if (event.key === LOGIN_TOKEN_KEY) window.location.reload();
    }
    window.addEventListener("storage", reloadOnLoginChange);
    return () => window.removeEventListener("storage", reloadOnLoginChange);
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>{children}</TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
