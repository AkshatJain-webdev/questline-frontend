"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";

import { ChangesetMeta } from "@/components/ChangesetMeta";
import { ErrorText } from "@/components/ErrorText";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Changeset, createChangeset, listChangesets } from "@/lib/api";

function ChangesetCard({ changeset }: { changeset: Changeset }) {
  return (
    <Card className="relative flex-row items-center gap-3 p-4 transition-colors hover:bg-accent">
      <div className="min-w-0 flex-1">
        {/* The ::after layer stretches this link over the whole card. */}
        <Link
          className="font-medium after:absolute after:inset-0"
          href={`/changesets/${changeset.id}`}
        >
          {changeset.summary}
        </Link>
        <ChangesetMeta changeset={changeset} />
      </div>
      {changeset.status === "accepted" && <Badge variant="secondary">Accepted</Badge>}
      {changeset.status === "rejected" && <Badge variant="outline">Rejected</Badge>}
    </Card>
  );
}

export default function ChangesetsPage() {
  const changesets = useQuery({ queryKey: ["changesets"], queryFn: listChangesets });
  const fileInput = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const queryClient = useQueryClient();
  const importRoadmap = useMutation({
    mutationFn: async (file: File) => {
      let body: unknown;
      try {
        body = JSON.parse(await file.text());
      } catch {
        throw new Error(`${file.name} isn't a JSON file`);
      }
      return createChangeset(body);
    },
    onSuccess: (changeset) => {
      queryClient.invalidateQueries({ queryKey: ["changesets"] });
      router.push(`/changesets/${changeset.id}`);
    },
  });

  const pending = changesets.data?.filter((changeset) => changeset.status === "pending") ?? [];
  const decided = changesets.data?.filter((changeset) => changeset.status !== "pending") ?? [];

  return (
    <div className="mx-auto w-full max-w-3xl p-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Changesets</h1>
        <Button disabled={importRoadmap.isPending} onClick={() => fileInput.current?.click()}>
          <Upload />
          Import roadmap
        </Button>
        <input
          ref={fileInput}
          className="hidden"
          type="file"
          accept=".json,application/json"
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Cleared so picking the same file again still fires a change.
            event.target.value = "";
            if (file) importRoadmap.mutate(file);
          }}
        />
      </div>
      <p className="mb-6 text-sm text-muted-foreground">
        An imported roadmap waits here for review before anything changes. Start from the{" "}
        <a
          className="text-primary underline-offset-4 hover:underline"
          href="/questline-roadmap-template.json"
          download
        >
          template
        </a>
        , or export a goal to see its file.
      </p>
      {importRoadmap.isError && (
        <div className="mb-4">
          <ErrorText message={importRoadmap.error.message} />
        </div>
      )}

      {changesets.isPending && <p className="text-muted-foreground">Loading changesets...</p>}
      {changesets.isError && <p className="text-destructive">{changesets.error.message}</p>}
      {changesets.data?.length === 0 && (
        <p className="text-muted-foreground">Nothing to review.</p>
      )}

      {pending.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">To review</h2>
          <ul className="space-y-2">
            {pending.map((changeset) => (
              <li key={changeset.id}>
                <ChangesetCard changeset={changeset} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {decided.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Decided</h2>
          <ul className="space-y-2">
            {decided.map((changeset) => (
              <li key={changeset.id}>
                <ChangesetCard changeset={changeset} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
