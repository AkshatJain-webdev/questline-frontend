"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { BestPickBadge } from "@/components/BestPickBadge";
import { ErrorText } from "@/components/ErrorText";
import { GoalColorDot } from "@/components/GoalColorDot";
import { SegmentedControl, SegmentOption } from "@/components/SegmentedControl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Focus,
  getConsistency,
  Goal,
  listDueReviews,
  pick,
  startReviewTest,
  startWorkSession,
} from "@/lib/api";
import { FOCUS_OPTIONS } from "@/lib/focus";
import { cn } from "@/lib/utils";

const MINUTES_OPTIONS: SegmentOption<string>[] = ["15", "30", "60", "90", "180"].map(
  (minutes) => ({ value: minutes, label: `${minutes}m` }),
);

// Days with any work done or partly done; no streaks, so a missed day costs nothing extra.
function ConsistencyDots() {
  const consistency = useQuery({ queryKey: ["consistency"], queryFn: getConsistency });
  if (!consistency.data) return null;
  const workedCount = consistency.data.days.filter((day) => day.worked).length;

  return (
    <div
      className="flex items-center gap-2"
      aria-label={`Worked ${workedCount} of the last 7 days`}
    >
      <div className="flex gap-1">
        {consistency.data.days.map((day) => (
          <span
            key={day.date}
            title={new Date(`${day.date}T00:00`).toLocaleDateString(undefined, {
              weekday: "long",
            })}
            className={cn("size-2.5 rounded-full", day.worked ? "bg-primary" : "bg-muted-foreground/25")}
          />
        ))}
      </div>
      <span className="text-sm text-muted-foreground">{workedCount}/7</span>
    </div>
  );
}

const REVIEW_TITLES_SHOWN = 3;

function ReviewsDue() {
  const router = useRouter();
  const dueReviews = useQuery({ queryKey: ["reviews-due"], queryFn: listDueReviews });
  const startReview = useMutation({
    mutationFn: startReviewTest,
    onSuccess: (knowledgeTest) =>
      router.push(`/knowledge-tests/${knowledgeTest.knowledge_test.id}`),
  });

  const due = dueReviews.data ?? [];
  if (due.length === 0) return null;
  const titles = due.slice(0, REVIEW_TITLES_SHOWN).map((dueReview) => dueReview.node.title);
  const more = due.length - titles.length;

  return (
    <Card className="gap-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">
            {due.length} {due.length === 1 ? "review" : "reviews"} due
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {titles.join(", ")}
            {more > 0 && ` and ${more} more`}
          </p>
        </div>
        <Button disabled={startReview.isPending} onClick={() => startReview.mutate()}>
          {startReview.isPending ? "Preparing..." : "Start review"}
        </Button>
      </div>
      <ErrorText message={startReview.error?.message} />
    </Card>
  );
}

export default function TodayPage() {
  const [focus, setFocus] = useState<Focus>("medium");
  const [minutes, setMinutes] = useState("60");
  // Goals skipped from their cards, until focus or minutes change.
  const [avoidGoalIds, setAvoidGoalIds] = useState<string[]>([]);
  // Tells the picker the best pick was passed over, so it learns from that once.
  const [skippedSuggestionId, setSkippedSuggestionId] = useState<string | null>(null);

  const suggestions = useQuery({
    queryKey: ["picker", focus, minutes, avoidGoalIds],
    queryFn: () => pick(focus, Number(minutes), avoidGoalIds, skippedSuggestionId),
    // Every call is logged as a Suggestion, so refetch only when the inputs change or the page
    // reopens.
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
  const canUseCards = items.length > 0 && !suggestions.isFetching;
  const canStart = canUseCards && !start.isPending && !start.isSuccess;

  function changeFocus(newFocus: Focus) {
    setFocus(newFocus);
    setAvoidGoalIds([]);
  }

  function changeMinutes(newMinutes: string) {
    setMinutes(newMinutes);
    setAvoidGoalIds([]);
  }

  function skipGoal(goal: Goal, isBestPick: boolean) {
    setSkippedSuggestionId(isBestPick ? (suggestions.data?.suggestion_id ?? null) : null);
    setAvoidGoalIds([...avoidGoalIds, goal.id]);
  }

  return (
    <div className="mx-auto w-full max-w-xl space-y-6 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Today</h1>
        <ConsistencyDots />
      </div>
      <ReviewsDue />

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
        {items.map((card, index) => {
          const { node, goal, reasons } = card;
          return (
            <li key={node.id}>
              <Card className={`gap-3 p-4 ${index === 0 ? "ring-2 ring-primary" : ""}`}>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <GoalColorDot color={goal.color} />
                  <span className="truncate">{goal.title}</span>
                  {index === 0 && (
                    <BestPickBadge
                      card={card}
                      nextCard={items[1]}
                      candidateCount={suggestions.data!.candidate_count}
                    />
                  )}
                </div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium">{node.title}</p>
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: `var(--focus-${node.focus})` }}
                      />
                      {card.calibrated_minutes} min
                      {card.calibrated_minutes !== node.est_minutes && (
                        <span>(estimate {node.est_minutes})</span>
                      )}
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
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {reasons.map((reason) => (
                      <Badge key={reason} variant="secondary">
                        {reason}
                      </Badge>
                    ))}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 text-muted-foreground"
                    disabled={!canUseCards}
                    onClick={() => skipGoal(goal, index === 0)}
                  >
                    <X />
                    Skip goal
                  </Button>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
