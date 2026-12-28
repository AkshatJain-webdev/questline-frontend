"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ErrorText } from "@/components/ErrorText";
import { EvidenceSection } from "@/components/EvidenceSection";
import { FinishWorkForm } from "@/components/FinishWorkForm";
import { NodeForm, NodeFormValues } from "@/components/NodeForm";
import { PrerequisiteSection } from "@/components/PrerequisiteSection";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  deleteNode,
  Goal,
  GoalNode,
  logWorkSession,
  needsTestPass,
  NodeChanges,
  Prerequisite,
  removeRequiredTest,
  startKnowledgeTest,
  updateNode,
  WorkSessionFinish,
} from "@/lib/api";

// Save sends only what the user actually changed.
function changedFields(node: GoalNode, values: NodeFormValues): NodeChanges {
  const changes: NodeChanges = {};
  if (values.title !== node.title) changes.title = values.title;
  if (values.description !== node.description) changes.description = values.description;
  if (values.done_criteria !== node.done_criteria) changes.done_criteria = values.done_criteria;
  if (values.parent_id !== node.parent_id) changes.parent_id = values.parent_id;
  if (values.optional !== node.optional) changes.optional = values.optional;
  if (values.score !== node.score) changes.score = values.score;
  if (values.est_minutes !== node.est_minutes) changes.est_minutes = values.est_minutes;
  if (values.focus !== node.focus) changes.focus = values.focus;
  if (values.tags.join(",") !== node.tags.join(",")) changes.tags = values.tags;
  return changes;
}

export function NodeDrawer({
  node,
  treeNodes,
  prerequisites,
  allNodes,
  goals,
  onAddChild,
  onClose,
}: {
  node: GoalNode | undefined;
  treeNodes: GoalNode[];
  prerequisites: Prerequisite[];
  allNodes: GoalNode[];
  goals: Goal[];
  onAddChild: (parentId: string) => void;
  onClose: () => void;
}) {
  return (
    <Sheet
      open={node !== undefined}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <SheetContent className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        {/* Keyed so the form and its errors start fresh for each node. */}
        {node && (
          <NodeDrawerBody
            key={node.id}
            node={node}
            treeNodes={treeNodes}
            prerequisites={prerequisites}
            allNodes={allNodes}
            goals={goals}
            onAddChild={onAddChild}
            onClose={onClose}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function NodeDrawerBody({
  node,
  treeNodes,
  prerequisites,
  allNodes,
  goals,
  onAddChild,
  onClose,
}: {
  node: GoalNode;
  treeNodes: GoalNode[];
  prerequisites: Prerequisite[];
  allNodes: GoalNode[];
  goals: Goal[];
  onAddChild: (parentId: string) => void;
  onClose: () => void;
}) {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isLoggingTime, setIsLoggingTime] = useState(false);
  const queryClient = useQueryClient();

  // One change can cascade through many statuses, across goals.
  function refreshTreesAndClose() {
    queryClient.invalidateQueries({ queryKey: ["tree"] });
    queryClient.invalidateQueries({ queryKey: ["nodes"] });
    onClose();
  }

  const save = useMutation({
    mutationFn: (changes: NodeChanges) => updateNode(node.id, changes),
    onSuccess: refreshTreesAndClose,
  });
  const logTime = useMutation({
    mutationFn: (finish: WorkSessionFinish) => logWorkSession(node.id, finish),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["picker"] });
      refreshTreesAndClose();
    },
  });
  const remove = useMutation({
    mutationFn: () => deleteNode(node.id),
    onSuccess: refreshTreesAndClose,
  });
  const router = useRouter();
  const startTest = useMutation({
    mutationFn: (isGate: boolean) => startKnowledgeTest(node.id, isGate),
    onSuccess: (knowledgeTest) => {
      // Requiring a test changes the node, so the tree must show it.
      queryClient.invalidateQueries({ queryKey: ["tree"] });
      router.push(`/knowledge-tests/${knowledgeTest.knowledge_test.id}`);
    },
  });
  const removeTestRequirement = useMutation({
    mutationFn: () => removeRequiredTest(node.id),
    onSuccess: refreshTreesAndClose,
  });
  const canRequireTest = node.status !== "done" && node.status !== "archived";
  const hasChildren = treeNodes.some((treeNode) => treeNode.parent_id === node.id);

  return (
    <>
      <SheetHeader>
        <SheetTitle>{node.title}</SheetTitle>
        <SheetDescription>
          {node.slug} · {node.status.replace("_", " ")} · {node.consumed_minutes} min spent ·
          abandoned {node.abandon_count} times
        </SheetDescription>
      </SheetHeader>

      {isLoggingTime ? (
        <div className="space-y-4 px-4 pb-4">
          <h3 className="font-medium">Log time</h3>
          <FinishWorkForm
            node={node}
            initialMinutes=""
            cancelLabel="Cancel"
            isSaving={logTime.isPending}
            errorMessage={logTime.error?.message}
            onSubmit={(finish) => logTime.mutate(finish)}
            onCancel={() => setIsLoggingTime(false)}
          />
        </div>
      ) : (
        <div className="space-y-6 px-4 pb-4">
          <NodeForm
            node={node}
            treeNodes={treeNodes}
            isSaving={save.isPending}
            errorMessage={save.error?.message}
            onSubmit={(values) => save.mutate(changedFields(node, values))}
            onCancel={onClose}
          />

          <PrerequisiteSection
            node={node}
            prerequisites={prerequisites}
            allNodes={allNodes}
            goals={goals}
          />

          {node.status !== "archived" && (
            <section className="space-y-2 border-t pt-4">
              <h3 className="font-medium">Test</h3>
              <p className="text-sm text-muted-foreground">
                {hasChildren
                  ? "Questions on the nodes under this one."
                  : "Questions on this node's done criteria."}
                {node.required_test !== null &&
                  (needsTestPass(node)
                    ? " It needs a passed test before it's done."
                    : " Its required test is passed.")}
              </p>
              <div className="flex flex-wrap gap-2">
                {needsTestPass(node) && (
                  <Button
                    onClick={() =>
                      router.push(`/knowledge-tests/${node.required_test?.knowledge_test_id}`)
                    }
                  >
                    Take the required test
                  </Button>
                )}
                <Button
                  variant="outline"
                  disabled={startTest.isPending}
                  onClick={() => startTest.mutate(false)}
                >
                  {startTest.isPending ? "Preparing..." : "Take a test"}
                </Button>
                {node.required_test === null && canRequireTest && (
                  <Button
                    variant="outline"
                    disabled={startTest.isPending}
                    onClick={() => startTest.mutate(true)}
                  >
                    Require a test
                  </Button>
                )}
                {needsTestPass(node) && (
                  <Button
                    variant="outline"
                    disabled={removeTestRequirement.isPending}
                    onClick={() => removeTestRequirement.mutate()}
                  >
                    Stop requiring it
                  </Button>
                )}
              </div>
              <ErrorText
                message={startTest.error?.message ?? removeTestRequirement.error?.message}
              />
            </section>
          )}

          <EvidenceSection nodeId={node.id} />

          <div className="border-t pt-4">
            <div className="flex justify-between">
              <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">Delete</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this node?</AlertDialogTitle>
                    <AlertDialogDescription>
                      &ldquo;{node.title}&rdquo; will be removed. This can&apos;t be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <ErrorText message={remove.error?.message} />
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep node</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      disabled={remove.isPending}
                      onClick={(event) => {
                        // Stays open until the delete finishes, so a refusal can be shown here.
                        event.preventDefault();
                        remove.mutate();
                      }}
                    >
                      Delete node
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <div className="flex gap-2">
                {/* Archiving needs every child archived first, so it can't gain a new one. */}
                {node.status !== "archived" && (
                  <Button variant="outline" onClick={() => onAddChild(node.id)}>
                    Add child
                  </Button>
                )}
                {node.status === "open" && (
                  <Button onClick={() => setIsLoggingTime(true)}>Log time</Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
