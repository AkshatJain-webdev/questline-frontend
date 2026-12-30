"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ErrorText } from "@/components/ErrorText";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Connections,
  createGithubWebhookSecret,
  createMcpAddress,
  getConnections,
  githubWebhookUrl,
} from "@/lib/api";

function CopyField({ id, label, value }: { id: string; label: string; value: string }) {
  const [isCopied, setIsCopied] = useState(false);

  return (
    <FormField id={id} label={label}>
      <div className="flex gap-2">
        <Input id={id} readOnly className="font-mono" value={value} />
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            await navigator.clipboard.writeText(value);
            setIsCopied(true);
          }}
        >
          {isCopied ? "Copied" : "Copy"}
        </Button>
      </div>
    </FormField>
  );
}

function McpAddressCard({ connections }: { connections: Connections }) {
  const queryClient = useQueryClient();
  const createAddress = useMutation({
    mutationFn: createMcpAddress,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["connections"] }),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Assistant address</CardTitle>
        <CardDescription>
          Add this address to Claude or another assistant as an MCP connector, so it can read your
          goals and propose changes. Anyone who has it can do the same, so keep it private.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {createAddress.data && (
          <>
            <CopyField id="mcp-address" label="Your address" value={createAddress.data} />
            <p className="text-sm text-muted-foreground">Copy it now; it won&apos;t be shown again.</p>
          </>
        )}
        {connections.has_mcp_address && !createAddress.data && (
          <p className="text-sm">
            You have an address. Replacing it stops the old one from working at once.
          </p>
        )}
        <ErrorText message={createAddress.error?.message} />
        <Button
          variant="outline"
          disabled={createAddress.isPending}
          onClick={() => createAddress.mutate()}
        >
          {connections.has_mcp_address ? "Replace address" : "Create address"}
        </Button>
      </CardContent>
    </Card>
  );
}

function GithubWebhookCard({ connections }: { connections: Connections }) {
  const queryClient = useQueryClient();
  const createSecret = useMutation({
    mutationFn: createGithubWebhookSecret,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["connections"] }),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>GitHub webhook</CardTitle>
        <CardDescription>
          Attaches pushed commits to your nodes when their message has a tag like{" "}
          <span className="font-mono whitespace-nowrap">[ql:node-slug]</span>. In the repository on
          GitHub, open Settings &gt; Webhooks and add a webhook with this URL and secret, content
          type application/json, for just the push event.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <CopyField
          id="github-webhook-url"
          label="Payload URL"
          value={githubWebhookUrl(connections)}
        />
        {createSecret.data && (
          <>
            <CopyField id="github-webhook-secret" label="Secret" value={createSecret.data} />
            <p className="text-sm text-muted-foreground">Copy it now; it won&apos;t be shown again.</p>
          </>
        )}
        {connections.has_github_webhook && !createSecret.data && (
          <p className="text-sm">
            You have a secret. Replacing it stops webhooks that use the old one.
          </p>
        )}
        <ErrorText message={createSecret.error?.message} />
        <Button
          variant="outline"
          disabled={createSecret.isPending}
          onClick={() => createSecret.mutate()}
        >
          {connections.has_github_webhook ? "Replace secret" : "Create secret"}
        </Button>
      </CardContent>
    </Card>
  );
}

export function ConnectionCards() {
  const connections = useQuery({ queryKey: ["connections"], queryFn: getConnections });

  return (
    <>
      <ErrorText message={connections.error?.message} />
      {connections.data && (
        <>
          <McpAddressCard connections={connections.data} />
          <GithubWebhookCard connections={connections.data} />
        </>
      )}
    </>
  );
}
