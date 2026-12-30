"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronsUpDown, CircleUser, LogOut } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { getCurrentUser, logOut } from "@/lib/api";

export function UserMenu() {
  const currentUser = useQuery({ queryKey: ["current-user"], queryFn: getCurrentUser });

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton aria-label="Account">
              <CircleUser />
              <span className="truncate">{currentUser.data?.email ?? "Account"}</span>
              <ChevronsUpDown className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" className="min-w-40">
            <DropdownMenuItem onSelect={() => logOut()}>
              <LogOut />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
