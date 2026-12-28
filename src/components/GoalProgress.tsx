import { ReadinessBar } from "@/components/ReadinessBar";
import { GoalForecast, GoalOverview } from "@/lib/api";

const NEGLECTED_MIN_DAYS = 3;
// The backend stops counting idle days here.
const MAX_IDLE_DAYS = 7;

// The date is a day on the user's calendar, so it's read in local time.
function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00`);
  const isThisYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: isThisYear ? undefined : "numeric",
  });
}

function formatProbability(probability: number): string {
  const percent = Math.round(probability * 100);
  if (percent === 0) return "under 1%";
  if (percent === 100) return "over 99%";
  return `${percent}%`;
}

function ReadyDates({ forecast }: { forecast: GoalForecast }) {
  // A rollup boss has no work of its own, so nothing is left to plan but the test.
  if (forecast.remaining_minutes === 0) return <p>Only the required test is left.</p>;
  if (forecast.median_date === null) {
    return <p>At your recent pace this won&apos;t be ready within two years.</p>;
  }
  const median = <span className="font-medium">{formatDate(forecast.median_date)}</span>;
  if (forecast.date_80_percent === null) return <p>50% likely to be ready by {median}</p>;
  if (forecast.date_80_percent === forecast.median_date) {
    return <p>80% likely to be ready by {median}</p>;
  }
  return (
    <p>
      50% likely to be ready by {median}, 80% by{" "}
      <span className="font-medium">{formatDate(forecast.date_80_percent)}</span>
    </p>
  );
}

function ForecastText({ forecast }: { forecast: GoalForecast }) {
  const isWorkLeft = forecast.remaining_minutes > 0;
  return (
    <div className="text-sm">
      <ReadyDates forecast={forecast} />
      {forecast.target_date !== null && forecast.probability_by_target !== null && (
        <p>
          {isWorkLeft
            ? `Chance by your target, ${formatDate(forecast.target_date)}: ${formatProbability(forecast.probability_by_target)}`
            : `Target ${formatDate(forecast.target_date)}`}
        </p>
      )}
      {isWorkLeft && !forecast.uses_own_pace && (
        <p className="text-xs text-muted-foreground">
          Assumes about 45 min a day until you have a week of history here.
        </p>
      )}
    </div>
  );
}

export function GoalProgress({
  overview,
  forecast,
}: {
  overview: GoalOverview;
  forecast?: GoalForecast;
}) {
  const { goal, readiness, days_idle: daysIdle, minutes_last_week: minutesLastWeek } = overview;
  return (
    <div className="space-y-2">
      {readiness !== null && readiness.readiness !== null && (
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Readiness</span>
            <span className="font-medium tabular-nums">{readiness.readiness}</span>
          </div>
          <ReadinessBar readiness={readiness} />
        </div>
      )}
      <p className="text-sm text-muted-foreground">
        {minutesLastWeek} of {goal.weekly_min_minutes} min in the last 7 days
        {daysIdle >= NEGLECTED_MIN_DAYS && (
          <span className="text-foreground">
            {" · "}
            {daysIdle >= MAX_IDLE_DAYS ? "no work in a week or more" : `idle ${daysIdle} days`}
          </span>
        )}
        {!forecast && goal.target_date !== null && ` · target ${formatDate(goal.target_date)}`}
      </p>
      {forecast && <ForecastText forecast={forecast} />}
    </div>
  );
}
