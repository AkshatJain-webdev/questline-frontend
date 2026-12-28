"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ErrorText } from "@/components/ErrorText";
import { GoalColorDot } from "@/components/GoalColorDot";
import { GoalForm } from "@/components/GoalForm";
import { GoalProgress } from "@/components/GoalProgress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { deleteGoal, getGoalsOverview, Goal, listForecasts } from "@/lib/api";

const ACTION_ICON_CLASSES = "text-primary hover:bg-primary/10 hover:text-primary";

export default function GoalsPage() {
  // Under "goals", so editing or deleting a goal refreshes both.
  const overviews = useQuery({ queryKey: ["goals", "overview"], queryFn: getGoalsOverview });
  const forecasts = useQuery({ queryKey: ["goals", "forecast"], queryFn: listForecasts });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | undefined>();
  const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null);

  function openForm(goal?: Goal) {
    setEditingGoal(goal);
    setIsFormOpen(true);
  }

  const queryClient = useQueryClient();
  const removeGoal = useMutation({
    mutationFn: (goalId: string) => deleteGoal(goalId),
    onSuccess: () => {
      // Other goals' trees can have prerequisites on the deleted nodes.
      queryClient.invalidateQueries({ queryKey: ["goals"] });
      queryClient.invalidateQueries({ queryKey: ["nodes"] });
      queryClient.invalidateQueries({ queryKey: ["tree"] });
      setGoalToDelete(null);
    },
  });

  function closeDeleteDialog() {
    setGoalToDelete(null);
    removeGoal.reset();
  }

  const activeGoalsFirst = [...(overviews.data ?? [])].sort(
    (first, second) => Number(first.goal.archived) - Number(second.goal.archived),
  );

  return (
    <div className="mx-auto w-full max-w-3xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Goals</h1>
        <Button onClick={() => openForm()}>
          <Plus />
          New goal
        </Button>
      </div>

      {overviews.isPending && <p className="text-muted-foreground">Loading goals...</p>}
      {overviews.isError && <p className="text-destructive">{overviews.error.message}</p>}
      {overviews.data?.length === 0 && <p className="text-muted-foreground">No goals yet.</p>}
      <ErrorText message={forecasts.error?.message} />
      {activeGoalsFirst.length > 0 && forecasts.data?.length === 0 && (
        <p className="mb-4 text-sm text-muted-foreground">
          To see when a goal is likely to be ready, require a test on its closing node.
        </p>
      )}

      <ul className="space-y-3">
        {activeGoalsFirst.map((overview) => {
          const { goal } = overview;
          return (
            <li key={goal.id}>
              <Card
                className={`relative gap-2 p-4 transition-colors hover:bg-accent ${
                  goal.archived ? "opacity-50" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <GoalColorDot color={goal.color} />
                  {/* The ::after layer stretches this link over the whole card. */}
                  <Link
                    className="min-w-0 flex-1 font-medium after:absolute after:inset-0"
                    href={`/goals/${goal.id}`}
                  >
                    {goal.title}
                  </Link>
                  <div className="relative z-10 flex items-center">
                    <Button
                      className={ACTION_ICON_CLASSES}
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${goal.title}`}
                      onClick={() => openForm(goal)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      className={ACTION_ICON_CLASSES}
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${goal.title}`}
                      onClick={() => setGoalToDelete(goal)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                {!goal.archived && (
                  <GoalProgress
                    overview={overview}
                    forecast={forecasts.data?.find((forecast) => forecast.goal_id === goal.id)}
                  />
                )}
              </Card>
            </li>
          );
        })}
      </ul>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingGoal ? "Edit goal" : "New goal"}</DialogTitle>
            <DialogDescription>A goal is one roadmap of nodes to work through.</DialogDescription>
          </DialogHeader>
          <GoalForm goal={editingGoal} onClose={() => setIsFormOpen(false)} />
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={goalToDelete !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) closeDeleteDialog();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this goal?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{goalToDelete?.title}&rdquo; and all of its nodes will be removed. This
              can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ErrorText message={removeGoal.error?.message} />
          <AlertDialogFooter>
            <AlertDialogCancel>Keep goal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={removeGoal.isPending}
              onClick={(event) => {
                // Stays open until the delete finishes, so a failure can be shown here.
                event.preventDefault();
                if (goalToDelete) removeGoal.mutate(goalToDelete.id);
              }}
            >
              Delete goal
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
