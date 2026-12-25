"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ErrorText } from "@/components/ErrorText";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { logIn } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [apiToken, setApiToken] = useState("");
  const login = useMutation({ mutationFn: logIn, onSuccess: () => router.replace("/") });

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Log in to Questline</CardTitle>
          <CardDescription>Enter the API token set on the backend.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              login.mutate(apiToken.trim());
            }}
          >
            <FormField id="api-token" label="API token">
              <Input
                id="api-token"
                type="password"
                autoComplete="current-password"
                required
                value={apiToken}
                onChange={(event) => setApiToken(event.target.value)}
              />
            </FormField>
            <ErrorText message={login.error?.message} />
            <Button type="submit" className="w-full" disabled={login.isPending}>
              Log in
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
