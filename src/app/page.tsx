"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Shuffle, Sparkles } from "lucide-react";
import { useState } from "react";

import { ErrorText } from "@/components/ErrorText";
import { GoalColorDot } from "@/components/GoalColorDot";
import { SegmentedControl, SegmentOption } from "@/components/SegmentedControl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Focus, pick, startWorkSession } from "@/lib/api";
import { FOCUS_OPTIONS } from "@/lib/focus";

const MINUTES_OPTIONS: SegmentOption<string>[] = ["15", "30", "60", "90", "180"].map(
  (minutes) => ({ value: minutes, label: `${minutes}m` }),
);

export default function TodayPage() {
  const [focus, setFocus] = useState<Focus>("medium");
  const [minutes, setMinutes] = useState("60");
  // Goals skipped with "I'm bored of this", until focus or minutes change.
  const [avoidGoalIds, setAvoidGoalIds] = useState<string[]>([]);
  const [showTopCardOnly, setShowTopCardOnly] = useState(false);

  const suggestions = useQuery({
    queryKey: ["picker", focus, minutes, avoidGoalIds],
    queryFn: () => pick(focus, Number(minutes), avoidGoalIds),
    // Every call is logged as a Suggestion, so refetch only when the inputs change or the page reopens.
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  });

  const queryClient = useQueryClient();
  const start = useMutation({
    mutationFn: ({ nodeId, suggestionId }: { nodeId: string; suggestionId: string }) =>
      startWorkSession(nodeId, focus, suggestionId),
    // RunningTimerRedirect opens /work-session once the running timer loads.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["active-work-session"] });
      queryClient.invalidateQueries({ queryKey: ["nodes"] });
      queryClient.invalidateQueries({ queryKey: ["tree"] });
    },
  });

  const items = suggestions.data?.items ?? [];
  const visibleItems = showTopCardOnly ? items.slice(0, 1) : items;
  const canUseCards = items.length > 0 && !suggestions.isFetching;
  const canStart = canUseCards && !start.isPending && !start.isSuccess;

  function changeFocus(newFocus: Focus) {
    setFocus(newFocus);
    setAvoidGoalIds([]);
    setShowTopCardOnly(false);
  }

  function changeMinutes(newMinutes: string) {
    setMinutes(newMinutes);
    setAvoidGoalIds([]);
    setShowTopCardOnly(false);
  }

  function skipTopCardGoal() {
    setAvoidGoalIds([...avoidGoalIds, items[0].goal.id]);
    setShowTopCardOnly(false);
  }

  return (
    <div className="mx-auto w-full max-w-xl space-y-6 p-4 sm:p-6">
      <h1 className="text-2xl font-semibold">Today</h1>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label id="today-focus-label">Energy</Label>
          <SegmentedControl
            labelId="today-focus-label"
            options={FOCUS_OPTIONS}
            value={focus}
            onChange={changeFocus}
          />
        </div>
        <div className="space-y-2">
          <Label id="today-minutes-label">Time available</Label>
          <SegmentedControl
            labelId="today-minutes-label"
            options={MINUTES_OPTIONS}
            value={minutes}
            onChange={changeMinutes}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {showTopCardOnly ? (
          <Button variant="outline" onClick={() => setShowTopCardOnly(false)}>
            Show all
          </Button>
        ) : (
          <Button disabled={!canUseCards} onClick={() => setShowTopCardOnly(true)}>
            <Sparkles />
            Pick for me
          </Button>
        )}
        <Button variant="outline" disabled={!canUseCards} onClick={skipTopCardGoal}>
          <Shuffle />
          I&apos;m bored of this
        </Button>
      </div>

      {avoidGoalIds.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Skipping {avoidGoalIds.length} {avoidGoalIds.length === 1 ? "goal" : "goals"}.{" "}
          <button
            className="text-primary underline-offset-4 hover:underline"
            onClick={() => setAvoidGoalIds([])}
          >
            Show them again
          </button>
        </p>
      )}

      <ErrorText message={suggestions.error?.message ?? start.error?.message} />

      {suggestions.isPending && (
        <div className="space-y-3">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      )}

      {suggestions.isSuccess && items.length === 0 && (
        <p className="text-muted-foreground">
          Nothing fits {minutes} minutes at {focus} energy. Try more time or a higher energy level.
        </p>
      )}

      <ul className={`space-y-3 ${suggestions.isFetching ? "opacity-60" : ""}`}>
        {visibleItems.map(({ node, goal, reasons }) => (
          <li key={node.id}>
            <Card className="gap-3 p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <GoalColorDot color={goal.color} />
                <span className="truncate">{goal.title}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="font-medium">{node.title}</p>
                  <p className="flex items-center gap-1.5 text-muted-foreground">
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: `var(--focus-${node.focus})` }}
                    />
                    {node.est_minutes} min
                  </p>
                </div>
                <Button
                  disabled={!canStart}
                  onClick={() =>
                    start.mutate({
                      nodeId: node.id,
                      suggestionId: suggestions.data!.suggestion_id,
                    })
                  }
                >
                  Start
                </Button>
              </div>
              {reasons.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {reasons.map((reason) => (
                    <Badge key={reason} variant="secondary">
                      {reason}
                    </Badge>
                  ))}
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
