"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FlaskConical, GitCommitHorizontal, Link as LinkIcon, StickyNote, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ErrorText } from "@/components/ErrorText";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addEvidence, deleteEvidence, Evidence, EvidenceKind, listEvidence } from "@/lib/api";

const KIND_ICONS: Record<EvidenceKind, React.ComponentType<{ className?: string }>> = {
  commit: GitCommitHorizontal,
  url: LinkIcon,
  note: StickyNote,
  test: FlaskConical,
};

function EvidenceText({ evidence }: { evidence: Evidence }) {
  const linkClassName = "underline underline-offset-4 hover:text-primary";
  if (evidence.attempt_id !== null) {
    return (
      <Link href={`/knowledge-tests/attempts/${evidence.attempt_id}`} className={linkClassName}>
        {evidence.text}
      </Link>
    );
  }
  if (evidence.url !== null) {
    return (
      <a href={evidence.url} target="_blank" rel="noreferrer" className={linkClassName}>
        {evidence.text || evidence.url}
      </a>
    );
  }
  return evidence.text;
}

export function EvidenceSection({ nodeId }: { nodeId: string }) {
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const queryClient = useQueryClient();
  const evidenceKey = ["evidence", nodeId];
  const evidenceList = useQuery({ queryKey: evidenceKey, queryFn: () => listEvidence(nodeId) });

  const add = useMutation({
    mutationFn: () => addEvidence(nodeId, url.trim() === "" ? null : url.trim(), text),
    onSuccess: () => {
      setText("");
      setUrl("");
      queryClient.invalidateQueries({ queryKey: evidenceKey });
    },
  });
  const remove = useMutation({
    mutationFn: deleteEvidence,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: evidenceKey }),
  });

  return (
    <section className="space-y-3 border-t pt-4">
      <h3 className="font-medium">Evidence</h3>
      {evidenceList.isPending && (
        <p className="text-sm text-muted-foreground">Loading evidence...</p>
      )}
      {evidenceList.data?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Nothing yet. Tests and tagged commits appear here by themselves.
        </p>
      )}
      <ul className="space-y-2">
        {evidenceList.data?.map((evidence) => {
          const KindIcon = KIND_ICONS[evidence.kind];
          return (
            <li key={evidence.id} className="flex items-start gap-2 text-sm">
              <KindIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 wrap-anywhere whitespace-pre-wrap">
                <EvidenceText evidence={evidence} />
              </span>
              <span className="shrink-0 text-xs leading-5 text-muted-foreground">
                {new Date(evidence.created_at).toLocaleDateString(undefined, {
                  day: "numeric",
                  month: "short",
                })}
              </span>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove evidence ${evidence.text || evidence.url}`}
                disabled={remove.isPending}
                onClick={() => remove.mutate(evidence.id)}
              >
                <X />
              </Button>
            </li>
          );
        })}
      </ul>

      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          add.mutate();
        }}
      >
        <FormField id="evidence-text" label="Note">
          <Input
            id="evidence-text"
            placeholder="What you made or learned"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </FormField>
        <FormField id="evidence-url" label="Link (optional)">
          <Input
            id="evidence-url"
            type="url"
            placeholder="https://..."
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </FormField>
        <Button
          type="submit"
          variant="outline"
          disabled={add.isPending || (text.trim() === "" && url.trim() === "")}
        >
          Add evidence
        </Button>
      </form>
      <ErrorText
        message={evidenceList.error?.message ?? add.error?.message ?? remove.error?.message}
      />
    </section>
  );
}
