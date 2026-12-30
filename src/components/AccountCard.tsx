"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ErrorText } from "@/components/ErrorText";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { changePassword, getCurrentUser } from "@/lib/api";

export function AccountCard() {
  const currentUser = useQuery({ queryKey: ["current-user"], queryFn: getCurrentUser });
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const savePassword = useMutation({
    mutationFn: () => changePassword(currentPassword, newPassword),
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account</CardTitle>
        <CardDescription>
          {currentUser.data && `Logged in as ${currentUser.data.email}. `}
          Changing your password logs out your other devices.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            savePassword.mutate();
          }}
        >
          <FormField id="current-password" label="Current password">
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </FormField>
          <FormField id="new-password" label="New password (at least 8 characters)">
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={128}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </FormField>
          <ErrorText message={savePassword.error?.message} />
          {savePassword.isSuccess && (
            <p className="text-sm text-muted-foreground">Password changed.</p>
          )}
          <Button type="submit" variant="outline" disabled={savePassword.isPending}>
            Change password
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
