import { Changeset } from "@/lib/api";

const SOURCE_LABELS: Record<Changeset["source"], string> = {
  user: "You",
  mcp: "Agent",
  llm: "AI",
};

export function ChangesetMeta({ changeset }: { changeset: Changeset }) {
  const changeCount = changeset.ops.length;
  const changes = changeCount === 1 ? "1 change" : `${changeCount} changes`;
  const createdAt = new Date(changeset.created_at).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <p className="text-sm text-muted-foreground">
      {SOURCE_LABELS[changeset.source]} · {changes} · {createdAt}
    </p>
  );
}
