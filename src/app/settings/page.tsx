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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getUserSettings, LlmProviderInfo, updateUserSettings, UserSettings } from "@/lib/api";

function formatUsd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

function currentProvider(userSettings: UserSettings): LlmProviderInfo {
  const provider = userSettings.llm_providers.find(
    (candidate) => candidate.id === userSettings.llm_provider,
  );
  if (!provider) throw new Error(`Unknown AI provider ${userSettings.llm_provider}`);
  return provider;
}

function ModelCard({ userSettings }: { userSettings: UserSettings }) {
  const queryClient = useQueryClient();
  const saveModel = useMutation({
    mutationFn: (modelId: string) => updateUserSettings({ llm_model: modelId }),
    onSuccess: (updated) => queryClient.setQueryData(["user-settings"], updated),
  });
  const { models } = currentProvider(userSettings);
  // Shows the new choice while it's being saved.
  const shownModelId = saveModel.isPending ? saveModel.variables : userSettings.llm_model;
  const shownModel = models.find((model) => model.id === shownModelId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI model</CardTitle>
        <CardDescription>
          Writes test questions, grades written answers and splits nodes that are too big, using
          your API key. A more capable model costs more per call.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <FormField id="llm-model" label="Model">
          <Select
            value={shownModelId}
            disabled={saveModel.isPending}
            onValueChange={(modelId) => saveModel.mutate(modelId)}
          >
            <SelectTrigger id="llm-model" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {models.map((model) => (
                <SelectItem key={model.id} value={model.id}>
                  {model.name} · {formatUsd(model.input_usd_per_million)} in,{" "}
                  {formatUsd(model.output_usd_per_million)} out
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        {shownModel && (
          <p className="text-sm text-muted-foreground">
            {shownModel.description}. {formatUsd(shownModel.input_usd_per_million)} per million
            input tokens, {formatUsd(shownModel.output_usd_per_million)} per million output tokens.
          </p>
        )}
        <ErrorText message={saveModel.error?.message} />
      </CardContent>
    </Card>
  );
}

function ApiKeyCard({ userSettings }: { userSettings: UserSettings }) {
  const queryClient = useQueryClient();
  const [apiKey, setApiKey] = useState("");
  const [isReplacing, setIsReplacing] = useState(false);
  const saveKey = useMutation({
    mutationFn: (newKey: string | null) => updateUserSettings({ llm_api_key: newKey }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["user-settings"], updated);
      setApiKey("");
      setIsReplacing(false);
    },
  });
  const showForm = !userSettings.has_llm_api_key || isReplacing;
  const provider = currentProvider(userSettings);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{provider.name} API key</CardTitle>
        <CardDescription>
          With your own key, the app writes test questions and grades written answers by itself.
          Without one, ask an assistant connected to Questline to do it.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {userSettings.has_llm_api_key && !isReplacing && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm">
              Saved key ending{" "}
              <span className="font-mono">{userSettings.llm_api_key_hint}</span>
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
            <FormField id="llm-api-key" label="API key">
              <Input
                id="llm-api-key"
                type="password"
                autoComplete="off"
                placeholder={provider.api_key_placeholder}
                required
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
              />
            </FormField>
            <p className="text-sm text-muted-foreground">
              It&apos;s checked with {provider.company}, stored encrypted on the server and only
              ever sent to {provider.company}.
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
          ${userSettings.llm_spend_this_month_usd.toFixed(2)} estimated on your key this month,
          from list prices. Calls stop once the cap is reached.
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
          <ApiKeyCard userSettings={userSettings.data} />
          <ModelCard userSettings={userSettings.data} />
          <SpendCard userSettings={userSettings.data} />
        </>
      )}
      <ConnectionCards />
      <AccountCard />
    </div>
  );
}
