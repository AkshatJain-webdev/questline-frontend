"use client";

import { Info } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { PickerCard } from "@/lib/api";

// The picker caps idle days at a week, so 7 means "a week or more".
const MAX_DAYS_IDLE = 7;

function idleText(daysIdle: number): string {
  if (daysIdle >= MAX_DAYS_IDLE) return "No time logged in the last 7 days";
  if (daysIdle === 0) return "Worked on today";
  return `Last worked on ${daysIdle} ${daysIdle === 1 ? "day" : "days"} ago`;
}

// Opens on hover with a mouse and on tap with a finger, since touch screens have no hover.
export function BestPickBadge({
  card,
  nextCard,
  candidateCount,
}: {
  card: PickerCard;
  nextCard: PickerCard | undefined;
  candidateCount: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { goal, score_breakdown: breakdown } = card;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        className="ml-auto shrink-0 rounded-4xl"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setIsOpen(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setIsOpen(false);
        }}
      >
        <Badge>
          Best pick
          <Info />
        </Badge>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3 text-sm">
        <PopoverHeader>
          <PopoverTitle>Why it&apos;s the best pick</PopoverTitle>
          <PopoverDescription>
            It scores highest of the {candidateCount} {candidateCount === 1 ? "node" : "nodes"}{" "}
            that fit your energy and time.
          </PopoverDescription>
        </PopoverHeader>
        <ul className="list-disc space-y-1 pl-4">
          <li>
            {goal.title}: {idleText(breakdown.goal_days_idle)}
          </li>
          {goal.weekly_min_minutes > 0 && (
            <li>
              {breakdown.goal_minutes_last_week} of {goal.weekly_min_minutes} weekly minutes done
            </li>
          )}
          <li>
            Time-of-day fit {breakdown.bandit_sample.toFixed(2)}: a random draw that learns from
            what you start and finish at this time of day (0.5 is neutral)
          </li>
          {breakdown.best_hours_factor !== 1 && (
            <li>
              Best hours ×{breakdown.best_hours_factor.toFixed(2)}: how often you finish{" "}
              {card.node.focus}-focus nodes at this time of day, compared with your best time
            </li>
          )}
          {breakdown.interview_boost > 0 && (
            <li>
              Interview ×{(1 + breakdown.interview_boost).toFixed(2)}: it matches a job description,
              and the boost grows as the date nears
            </li>
          )}
          {breakdown.nodes_brought_closer > 0 && (
            <li>
              Finishing it brings {breakdown.nodes_brought_closer} locked{" "}
              {breakdown.nodes_brought_closer === 1 ? "node" : "nodes"} closer to opening
            </li>
          )}
        </ul>
        <p className="text-muted-foreground">
          Score {breakdown.score.toFixed(2)}
          {nextCard && `; the next card scores ${nextCard.score_breakdown.score.toFixed(2)}`}.
        </p>
      </PopoverContent>
    </Popover>
  );
}
