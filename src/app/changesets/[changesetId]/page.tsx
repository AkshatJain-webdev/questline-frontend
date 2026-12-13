"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, X } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { ChangesetMeta } from "@/components/ChangesetMeta";
import { ErrorText } from "@/components/ErrorText";
import { GoalColorDot } from "@/components/GoalColorDot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  acceptChangeset,
  getChangeset,
  listGoals,
  listNodes,
  rejectChangeset,
} from "@/lib/api";
import { buildChangesetDiff, DiffNode, NodeChange } from "@/lib/changesetDiff";
import { cn } from "@/lib/utils";

const CHANGE_BADGES: Record<Exclude<NodeChange, "context">, { label: string; color: string }> = {
  added: { label: "Added", color: "var(--status-done)" },
  changed: { label: "Changed", color: "var(--status-in-progress)" },
  archived: { label: "Archived", color: "var(--destructive)" },
};

function DiffNodeRow({ node }: { node: DiffNode }) {
  const badge = node.change === "context" ? null : CHANGE_BADGES[node.change];

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span
          className={cn(
            "font-medium",
            node.change === "context" && "font-normal text-muted-foreground",
            node.change === "archived" && "text-muted-foreground line-through",
          )}
        >
          {node.title}
        </span>
        <span className="text-xs text-muted-foreground">{node.slug}</span>
        {badge && (
          <span className="text-xs font-medium" style={{ color: badge.color }}>
            {badge.label}
          </span>
        )}
      </div>
      {node.fieldChanges.map((fieldChange) => (
        <p key={fieldChange.field} className="text-sm text-muted-foreground">
          {fieldChange.field}:{" "}
          {/* Already equal once the changeset has been accepted. */}
          {fieldChange.before !== fieldChange.after && (
            <>
              <s>{fieldChange.before}</s> →{" "}
            </>
          )}
          <span className="text-foreground">{fieldChange.after}</span>
        </p>
      ))}
    </div>
  );
}

function DiffTree({ nodes }: { nodes: DiffNode[] }) {
  return (
    <ul className="space-y-2">
      {nodes.map((node) => (
        <li key={node.reference}>
          <DiffNodeRow node={node} />
          {node.children.length > 0 && (
            <div className="mt-2 ml-1.5 border-l pl-4">
              <DiffTree nodes={node.children} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function ChangesetPage() {
  const { changesetId } = useParams<{ changesetId: string }>();
  const changeset = useQuery({
    queryKey: ["changesets", changesetId],
    queryFn: () => getChangeset(changesetId),
  });
  const goals = useQuery({ queryKey: ["goals"], queryFn: listGoals });
  const nodes = useQuery({ queryKey: ["nodes"], queryFn: listNodes });

  const queryClient = useQueryClient();
  const accept = useMutation({
    mutationFn: () => acceptChangeset(changesetId),
    onSuccess: () => {
      for (const queryKey of [["changesets"], ["goals"], ["nodes"], ["tree"], ["picker"]]) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });
  const reject = useMutation({
    mutationFn: () => rejectChangeset(changesetId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["changesets"] }),
  });

  const errorMessage = changeset.error?.message ?? goals.error?.message ?? nodes.error?.message;
  const diff =
    changeset.data && goals.data && nodes.data
      ? buildChangesetDiff(changeset.data.ops, goals.data, nodes.data)
      : null;
  const isDeciding = accept.isPending || reject.isPending;

  return (
    <div className="mx-auto w-full max-w-3xl p-6">
      <Link
        href="/changesets"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"
      >
        <ArrowLeft className="size-4" />
        Changesets
      </Link>

      {errorMessage && <p className="text-destructive">{errorMessage}</p>}
      {!errorMessage && !diff && <p className="text-muted-foreground">Loading changeset...</p>}

      {changeset.data && diff && (
        <>
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold">{changeset.data.summary}</h1>
              <ChangesetMeta changeset={changeset.data} />
            </div>
            {changeset.data.status === "pending" ? (
              <div className="flex gap-2">
                <Button variant="outline" disabled={isDeciding} onClick={() => reject.mutate()}>
                  <X />
                  Reject
                </Button>
                <Button disabled={isDeciding} onClick={() => accept.mutate()}>
                  <Check />
                  Accept
                </Button>
              </div>
            ) : (
              <Badge variant={changeset.data.status === "accepted" ? "secondary" : "outline"}>
                {changeset.data.status === "accepted" ? "Accepted" : "Rejected"}
              </Badge>
            )}
          </div>
          {(accept.isError || reject.isError) && (
            <div className="mb-4">
              <ErrorText message={accept.error?.message ?? reject.error?.message} />
            </div>
          )}

          <div className="space-y-4">
            {diff.map((goal) => (
              <Card key={goal.reference} className="gap-4 p-4">
                <div className="flex items-center gap-2">
                  <GoalColorDot color={goal.color} />
                  <h2 className="font-semibold">{goal.title}</h2>
                  {goal.isNew && (
                    <span
                      className="text-xs font-medium"
                      style={{ color: CHANGE_BADGES.added.color }}
                    >
                      New goal
                    </span>
                  )}
                </div>
                {goal.roots.length > 0 && <DiffTree nodes={goal.roots} />}
                {goal.prerequisiteLines.length > 0 && (
                  <ul className="space-y-1 text-sm">
                    {goal.prerequisiteLines.map((line, index) => (
                      <li key={index}>
                        <span
                          className="font-medium"
                          style={{
                            color:
                              line.change === "added"
                                ? CHANGE_BADGES.added.color
                                : CHANGE_BADGES.archived.color,
                          }}
                        >
                          {line.change === "added" ? "+ " : "− "}
                        </span>
                        <span className={cn(line.change === "removed" && "line-through")}>
                          {line.nodeTitle} needs {line.prerequisiteTitle}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
