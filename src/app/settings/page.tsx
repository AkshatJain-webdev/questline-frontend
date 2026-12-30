"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { AccountCard } from "@/components/AccountCard";
import { ConnectionCards } from "@/components/ConnectionCards";
import { ErrorText } from "@/components/ErrorText";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getUserSettings, updateUserSettings, UserSettings } from "@/lib/api";

function ClaudeKeyCard({ userSettings }: { userSettings: UserSettings }) {
  const queryClient = useQueryClient();
  const [apiKey, setApiKey] = useState("");
  const [isReplacing, setIsReplacing] = useState(false);
  const saveKey = useMutation({
    mutationFn: (newKey: string | null) => updateUserSettings({ anthropic_api_key: newKey }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["user-settings"], updated);
      setApiKey("");
      setIsReplacing(false);
    },
  });
  const showForm = !userSettings.has_anthropic_api_key || isReplacing;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Claude API key</CardTitle>
        <CardDescription>
          With your own key, the app writes test questions and grades written answers by itself,
          using <span className="whitespace-nowrap">{userSettings.llm_model}</span>. Without one,
          ask an assistant connected to Questline to write questions and grade answers.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {userSettings.has_anthropic_api_key && !isReplacing && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm">
              Saved key ending{" "}
              <span className="font-mono">{userSettings.anthropic_api_key_hint}</span>
            </p>
            <div className="ml-auto flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsReplacing(true)}>
                Replace
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={saveKey.isPending}
                onClick={() => saveKey.mutate(null)}
              >
                Remove
              </Button>
            </div>
          </div>
        )}
        {showForm && (
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              saveKey.mutate(apiKey.trim());
            }}
          >
            <FormField id="anthropic-api-key" label="API key">
              <Input
                id="anthropic-api-key"
                type="password"
                autoComplete="off"
                placeholder="sk-ant-..."
                required
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
              />
            </FormField>
            <p className="text-sm text-muted-foreground">
              It&apos;s checked with Anthropic, stored encrypted on the server and only ever sent to
              Anthropic.
            </p>
            <div className="flex gap-2">
              <Button type="submit" disabled={saveKey.isPending}>
                {saveKey.isPending ? "Checking..." : "Save key"}
              </Button>
              {isReplacing && (
                <Button type="button" variant="outline" onClick={() => setIsReplacing(false)}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        )}
        <ErrorText message={saveKey.error?.message} />
      </CardContent>
    </Card>
  );
}

function SpendCard({ userSettings }: { userSettings: UserSettings }) {
  const queryClient = useQueryClient();
  const [cap, setCap] = useState(String(userSettings.llm_monthly_cap_usd));
  const saveCap = useMutation({
    mutationFn: (newCap: number) => updateUserSettings({ llm_monthly_cap_usd: newCap }),
    onSuccess: (updated) => queryClient.setQueryData(["user-settings"], updated),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly spend</CardTitle>
        <CardDescription>
          ${userSettings.llm_spend_this_month_usd.toFixed(2)} spent on your key this month. Calls
          stop once the cap is reached.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            saveCap.mutate(Number(cap));
          }}
        >
          <FormField id="monthly-cap" label="Cap in US dollars">
            <Input
              id="monthly-cap"
              type="number"
              min={0}
              step="0.5"
              className="w-32"
              required
              value={cap}
              onChange={(event) => setCap(event.target.value)}
            />
          </FormField>
          <Button type="submit" variant="outline" disabled={saveCap.isPending}>
            Save cap
          </Button>
        </form>
        <div className="mt-2">
          <ErrorText message={saveCap.error?.message} />
        </div>
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  const userSettings = useQuery({ queryKey: ["user-settings"], queryFn: getUserSettings });

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-6">
      <h1 className="text-2xl font-semibold">Settings</h1>
      {userSettings.isPending && <p className="text-muted-foreground">Loading settings...</p>}
      {userSettings.isError && <p className="text-destructive">{userSettings.error.message}</p>}
      {userSettings.data && (
        <>
          <ClaudeKeyCard userSettings={userSettings.data} />
          <SpendCard userSettings={userSettings.data} />
        </>
      )}
      <ConnectionCards />
      <AccountCard />
    </div>
  );
}
