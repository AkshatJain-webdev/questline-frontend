import { GoalReadiness } from "@/lib/api";

const UNTESTED_CAP = 60;

export function ReadinessBar({ readiness }: { readiness: GoalReadiness }) {
  return (
    <>
      <div
        className="h-2 rounded-full bg-primary/15"
        title={`Done ${Math.round(readiness.coverage * 100)}%, tested mastery ${Math.round(
          readiness.mastery * 100,
        )}%`}
      >
        <div
          className="h-2 rounded-full bg-primary"
          style={{ width: `${readiness.readiness ?? 0}%` }}
        />
      </div>
      {readiness.capped && readiness.readiness === UNTESTED_CAP && (
        <p className="text-xs text-muted-foreground">
          Held at {UNTESTED_CAP} until its required test is passed.
        </p>
      )}
    </>
  );
}
