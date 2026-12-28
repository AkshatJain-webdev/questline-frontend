"use client";

import Link from "next/link";
import { useState } from "react";

import { ErrorText } from "@/components/ErrorText";
import { FormField } from "@/components/FormField";
import { SegmentedControl, SegmentOption } from "@/components/SegmentedControl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  GoalNode,
  needsTestPass,
  TimeDriftReason,
  WorkSessionFinish,
  WorkSessionOutcome,
} from "@/lib/api";

const OUTCOME_OPTIONS: SegmentOption<WorkSessionOutcome>[] = [
  { value: "done", label: "Done", color: "var(--status-done)" },
  { value: "partial", label: "Partial", color: "var(--status-in-progress)" },
  { value: "abandoned", label: "Abandoned", color: "var(--destructive)" },
];

type DriftChoice = TimeDriftReason | "skip";

const ESTIMATE_OFF_OPTION: SegmentOption<DriftChoice> = {
  value: "estimate_off",
  label: "Estimate was off",
};
const SLOW_OPTION: SegmentOption<DriftChoice> = { value: "slow", label: "I was slow" };
const SKIP_OPTION: SegmentOption<DriftChoice> = { value: "skip", label: "Skip" };

// SPEC asks why when the node's total time is at least 1.5x its estimate, or at most half of it.
function timeDrift(node: GoalNode, totalMinutes: number): "over" | "under" | null {
  if (node.est_minutes === 0) return null;
  if (totalMinutes >= node.est_minutes * 1.5) return "over";
  if (totalMinutes <= node.est_minutes * 0.5) return "under";
  return null;
}

export function FinishWorkForm({
  node,
  initialMinutes,
  cancelLabel,
  isSaving,
  errorMessage,
  onSubmit,
  onCancel,
}: {
  node: GoalNode;
  initialMinutes: string;
  cancelLabel: string;
  isSaving: boolean;
  errorMessage?: string;
  onSubmit: (finish: WorkSessionFinish) => void;
  onCancel: () => void;
}) {
  const isWaitingForTest = needsTestPass(node);
  const outcomeOptions = isWaitingForTest
    ? OUTCOME_OPTIONS.filter((option) => option.value !== "done")
    : OUTCOME_OPTIONS;
  const [outcome, setOutcome] = useState<WorkSessionOutcome>(
    isWaitingForTest ? "partial" : "done",
  );
  const [minutes, setMinutes] = useState(initialMinutes);
  const [note, setNote] = useState("");
  const [driftChoice, setDriftChoice] = useState<DriftChoice>("skip");

  const totalMinutes = node.consumed_minutes + Number(minutes);
  const drift = outcome === "done" && minutes !== "" ? timeDrift(node, totalMinutes) : null;
  // Finishing early can't be because you were slow.
  const driftOptions =
    drift === "over"
      ? [ESTIMATE_OFF_OPTION, SLOW_OPTION, SKIP_OPTION]
      : [ESTIMATE_OFF_OPTION, SKIP_OPTION];
  const chosenDrift = driftOptions.some((option) => option.value === driftChoice)
    ? driftChoice
    : "skip";

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({
          outcome,
          minutes: Number(minutes),
          note,
          time_drift_reason: drift && chosenDrift !== "skip" ? chosenDrift : null,
        });
      }}
    >
      <div className="space-y-2">
        <Label id="finish-outcome-label">How did it go?</Label>
        <SegmentedControl
          labelId="finish-outcome-label"
          options={outcomeOptions}
          value={outcome}
          onChange={setOutcome}
        />
        {isWaitingForTest && (
          <p className="text-sm text-muted-foreground">
            This node can be done once its test is passed.{" "}
            <Link
              className="text-primary underline-offset-4 hover:underline"
              href={`/knowledge-tests/${node.required_test?.knowledge_test_id}`}
            >
              Take the test
            </Link>
          </p>
        )}
      </div>

      <FormField id="finish-minutes" label="Minutes">
        <Input
          id="finish-minutes"
          type="number"
          min={0}
          required
          value={minutes}
          onChange={(event) => setMinutes(event.target.value)}
        />
      </FormField>

      {drift && (
        <div className="space-y-2">
          <Label id="finish-drift-label">
            {totalMinutes} min in total against an estimate of {node.est_minutes}. Why?
          </Label>
          <SegmentedControl
            labelId="finish-drift-label"
            options={driftOptions}
            value={chosenDrift}
            onChange={setDriftChoice}
          />
        </div>
      )}

      <FormField id="finish-note" label="Note">
        <Textarea
          id="finish-note"
          rows={2}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </FormField>

      <ErrorText message={errorMessage} />

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button type="submit" disabled={isSaving}>
          Save
        </Button>
      </div>
    </form>
  );
}
