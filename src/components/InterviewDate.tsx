import { daysUntil, formatDate } from "@/lib/dates";

function relativeDay(days: number): string {
  if (days < 0) return "past";
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

export function InterviewDate({ roundDate }: { roundDate: string }) {
  return (
    <p className="text-sm text-muted-foreground">
      {formatDate(roundDate)} · {relativeDay(daysUntil(roundDate))}
    </p>
  );
}
