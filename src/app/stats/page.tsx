"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { ErrorText } from "@/components/ErrorText";
import { GoalColorDot } from "@/components/GoalColorDot";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Focus,
  getStatsOverview,
  GoalNode,
  HourBucket,
  proposeSplit,
  StatsOverview,
} from "@/lib/api";

const FOCUS_ROWS: Focus[] = ["low", "medium", "deep"];
const HOUR_COLUMNS: { bucket: HourBucket; label: string }[] = [
  { bucket: "morning", label: "Morning" },
  { bucket: "afternoon", label: "Afternoon" },
  { bucket: "evening", label: "Evening" },
  { bucket: "night", label: "Night" },
];

function ReadinessCard({ goals }: { goals: StatsOverview["goals"] }) {
  const withReadiness = goals.filter((goalStats) => goalStats.readiness?.readiness != null);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Readiness</CardTitle>
        <CardDescription>
          Half how much of each goal&apos;s required work is done, half how well tests show you
          know it now.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {withReadiness.length === 0 && (
          <p className="text-sm text-muted-foreground">No goal has required nodes yet.</p>
        )}
        <ul className="space-y-3">
          {withReadiness.map(({ goal, readiness }) => (
            <li key={goal.id} className="space-y-1">
              <div className="flex items-center gap-2 text-sm">
                <GoalColorDot color={goal.color} />
                <span className="min-w-0 flex-1 truncate">{goal.title}</span>
                <span className="font-medium tabular-nums">{readiness!.readiness}</span>
              </div>
              <div
                className="h-2 rounded-full bg-primary/15"
                title={`Done ${Math.round(readiness!.coverage * 100)}%, tested mastery ${Math.round(
                  readiness!.mastery * 100,
                )}%`}
              >
                <div
                  className="h-2 rounded-full bg-primary"
                  style={{ width: `${readiness!.readiness}%` }}
                />
              </div>
              {readiness!.capped && (
                <p className="text-xs text-muted-foreground">
                  Held at 60 until its required test is passed.
                </p>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function BestHoursCard({ stats }: { stats: StatsOverview }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Best hours</CardTitle>
        <CardDescription>
          How often timed work gets finished, by focus and time of day, over the last 30 days.
          Cells need {stats.best_hours_min_sessions} sessions before they count.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0.5 text-sm">
          <thead>
            <tr>
              <th className="sr-only">Focus</th>
              {HOUR_COLUMNS.map((column) => (
                <th key={column.bucket} className="px-1 pb-1 font-normal text-muted-foreground">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FOCUS_ROWS.map((focus) => (
              <tr key={focus}>
                <th className="pr-2 text-left font-normal text-muted-foreground capitalize">
                  {focus}
                </th>
                {HOUR_COLUMNS.map((column) => {
                  const cell = stats.best_hours.find(
                    (each) => each.focus === focus && each.hour_bucket === column.bucket,
                  )!;
                  const rate = cell.completion_rate;
                  return (
                    <td
                      key={column.bucket}
                      title={
                        rate === null
                          ? `${cell.sessions} timed sessions; not enough yet`
                          : `${Math.round(rate * 100)}% finished of ${cell.sessions} sessions`
                      }
                      className={`h-12 min-w-16 rounded text-center ${
                        rate !== null && rate >= 0.6 ? "text-primary-foreground" : ""
                      } ${rate === null ? "bg-muted text-muted-foreground" : ""}`}
                      style={
                        rate === null
                          ? undefined
                          : {
                              backgroundColor: `color-mix(in oklab, var(--primary) ${Math.round(
                                12 + 78 * rate,
                              )}%, transparent)`,
                            }
                      }
                    >
                      <div className="font-medium tabular-nums">
                        {rate === null ? "—" : `${Math.round(rate * 100)}%`}
                      </div>
                      <div className="text-xs opacity-80">{cell.sessions}</div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

function CalibrationCard({ stats }: { stats: StatsOverview }) {
  const { finished_nodes: finished, estimate_off: estimateOff } = stats.estimate_accuracy;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Estimates</CardTitle>
        <CardDescription>
          How long you take against your estimates. The picker scales estimates by these.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground">Estimates you called off</p>
          <p className="text-2xl font-semibold tabular-nums">
            {finished === 0 ? "—" : `${estimateOff} of ${finished}`}
          </p>
        </div>
        {stats.calibration.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Finish at least two nodes of the same goal and focus to see how long you take.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="pb-1 font-normal">Goal</th>
                <th className="pb-1 font-normal">Focus</th>
                <th className="pb-1 text-right font-normal">You take</th>
                <th className="pb-1 text-right font-normal">Nodes</th>
              </tr>
            </thead>
            <tbody>
              {stats.calibration.map((bucket) => (
                <tr key={`${bucket.goal_title}-${bucket.focus}`} className="border-t">
                  <td className="py-1.5">{bucket.goal_title}</td>
                  <td className="py-1.5 capitalize">{bucket.focus}</td>
                  <td className="py-1.5 text-right tabular-nums">
                    {bucket.multiplier.toFixed(1)}×
                  </td>
                  <td className="py-1.5 text-right tabular-nums">{bucket.finished_nodes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

function SplitRow({ node }: { node: GoalNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const split = useMutation({
    mutationFn: () => proposeSplit(node.id),
    onSuccess: (changeset) => {
      queryClient.invalidateQueries({ queryKey: ["changesets"] });
      router.push(`/changesets/${changeset.id}`);
    },
  });
  return (
    <li className="space-y-1 border-t py-2 first:border-t-0">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{node.title}</p>
          <p className="text-xs text-muted-foreground">Abandoned {node.abandon_count} times</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={split.isPending}
          onClick={() => split.mutate()}
        >
          {split.isPending ? "Proposing..." : "Propose a split"}
        </Button>
      </div>
      <ErrorText message={split.error?.message} />
    </li>
  );
}

export default function StatsPage() {
  const stats = useQuery({ queryKey: ["stats"], queryFn: getStatsOverview });

  if (stats.isPending) return <p className="p-6 text-muted-foreground">Loading stats...</p>;
  if (stats.isError) return <p className="p-6 text-destructive">{stats.error.message}</p>;
  const workedDays = stats.data.consistency.days.filter((day) => day.worked).length;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-2xl font-semibold">Stats</h1>
        <p className="text-sm text-muted-foreground">Worked {workedDays} of the last 7 days</p>
      </div>
      <ReadinessCard goals={stats.data.goals} />
      <BestHoursCard stats={stats.data} />
      <CalibrationCard stats={stats.data} />
      {stats.data.nodes_to_split.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Split these</CardTitle>
            <CardDescription>
              Nodes you keep abandoning are usually too big for one sitting. A split arrives as a
              changeset to review.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul>
              {stats.data.nodes_to_split.map((node) => (
                <SplitRow key={node.id} node={node} />
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
