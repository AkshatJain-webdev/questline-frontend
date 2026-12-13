import { ChangesetOperation, Goal, GoalNode } from "@/lib/api";

// "context" is an existing node shown only because something under it changed.
export type NodeChange = "added" | "changed" | "archived" | "context";

export type FieldChange = { field: string; before: string; after: string };

export type DiffNode = {
  reference: string;
  title: string;
  slug: string;
  change: NodeChange;
  fieldChanges: FieldChange[];
  children: DiffNode[];
};

export type PrerequisiteLine = {
  change: "added" | "removed";
  nodeTitle: string;
  prerequisiteTitle: string;
};

export type DiffGoal = {
  reference: string;
  title: string;
  color: string;
  isNew: boolean;
  roots: DiffNode[];
  prerequisiteLines: PrerequisiteLine[];
};

type Entry = {
  title: string;
  slug: string;
  goalReference: string;
  parentReference: string | null;
  change: NodeChange;
  fieldChanges: FieldChange[];
};

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "none";
  if (Array.isArray(value)) return value.length > 0 ? value.join(", ") : "none";
  if (typeof value === "boolean") return value ? "yes" : "no";
  return String(value);
}

function contextEntry(node: GoalNode): Entry {
  return {
    title: node.title,
    slug: node.slug,
    goalReference: node.goal_id,
    parentReference: node.parent_id,
    change: "context",
    fieldChanges: [],
  };
}

// Works out what a changeset would do, from its ops and the goals and nodes as they are now.
export function buildChangesetDiff(
  ops: ChangesetOperation[],
  goals: Goal[],
  nodes: GoalNode[],
): DiffGoal[] {
  const goalsById = new Map(goals.map((goal) => [goal.id, goal]));
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const newGoals = new Map<string, { title: string; color: string }>();
  // Keyed by an existing node id, or by the $key of a node the changeset creates.
  const entries = new Map<string, Entry>();
  const prerequisiteLines: (PrerequisiteLine & { goalReference: string })[] = [];

  function titleOf(reference: string | null): string {
    if (reference === null) return "none";
    // Ids were checked when the changeset was created, so a missing one was deleted since.
    return entries.get(reference)?.title ?? nodesById.get(reference)?.title ?? "a deleted node";
  }

  function entryForExisting(node: GoalNode): Entry {
    const existing = entries.get(node.id);
    if (existing) return existing;
    const entry = contextEntry(node);
    entries.set(node.id, entry);
    return entry;
  }

  for (const op of ops) {
    switch (op.op) {
      case "create_goal":
        newGoals.set(op.key, { title: op.title, color: op.color });
        break;
      case "create_node":
        entries.set(op.key, {
          title: op.title,
          slug: op.slug,
          goalReference: op.goal,
          parentReference: op.parent,
          change: "added",
          fieldChanges: [],
        });
        break;
      case "update_node": {
        const node = nodesById.get(op.node);
        if (!node) break;
        const entry = entryForExisting(node);
        if (entry.change === "context") entry.change = "changed";
        for (const [field, after] of Object.entries(op.changes)) {
          if (field === "parent_id") {
            // Shown where it's moving to.
            entry.parentReference = (after as string | null) ?? null;
            entry.fieldChanges.push({
              field: "parent",
              before: titleOf(node.parent_id),
              after: titleOf((after as string | null) ?? null),
            });
          } else {
            entry.fieldChanges.push({
              field: field.replaceAll("_", " "),
              before: formatValue(node[field as keyof GoalNode]),
              after: formatValue(after),
            });
          }
        }
        break;
      }
      case "archive_node": {
        const node = nodesById.get(op.node);
        if (node) entryForExisting(node).change = "archived";
        break;
      }
      case "add_prerequisite":
      case "remove_prerequisite":
        prerequisiteLines.push({
          change: op.op === "add_prerequisite" ? "added" : "removed",
          nodeTitle: titleOf(op.node),
          prerequisiteTitle: titleOf(op.prerequisite_node),
          goalReference:
            entries.get(op.node)?.goalReference ?? nodesById.get(op.node)?.goal_id ?? "",
        });
        break;
    }
  }

  // Existing ancestors of anything changed, so each change is shown where it sits in the tree.
  for (const entry of [...entries.values()]) {
    let parentReference = entry.parentReference;
    while (parentReference !== null && !entries.has(parentReference)) {
      const parent = nodesById.get(parentReference);
      if (!parent) break;
      entries.set(parent.id, contextEntry(parent));
      parentReference = parent.parent_id;
    }
  }

  const groups = new Map<string, DiffGoal>();
  function groupFor(goalReference: string): DiffGoal {
    const existing = groups.get(goalReference);
    if (existing) return existing;
    const goal = newGoals.get(goalReference) ?? goalsById.get(goalReference);
    const group: DiffGoal = {
      reference: goalReference,
      title: goal?.title ?? "Deleted goal",
      color: goal?.color ?? "var(--muted-foreground)",
      isNew: newGoals.has(goalReference),
      roots: [],
      prerequisiteLines: [],
    };
    groups.set(goalReference, group);
    return group;
  }

  for (const goalKey of newGoals.keys()) groupFor(goalKey);

  const diffNodes = new Map<string, DiffNode>();
  for (const [reference, entry] of entries) {
    diffNodes.set(reference, {
      reference,
      title: entry.title,
      slug: entry.slug,
      change: entry.change,
      fieldChanges: entry.fieldChanges,
      children: [],
    });
  }
  for (const [reference, entry] of entries) {
    const diffNode = diffNodes.get(reference)!;
    const parent = entry.parentReference ? diffNodes.get(entry.parentReference) : undefined;
    if (parent) parent.children.push(diffNode);
    else groupFor(entry.goalReference).roots.push(diffNode);
  }

  for (const { goalReference, ...line } of prerequisiteLines) {
    groupFor(goalReference).prerequisiteLines.push(line);
  }

  return [...groups.values()];
}
