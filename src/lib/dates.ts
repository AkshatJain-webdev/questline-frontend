// An ISO date is a day on the user's calendar, so it's read in local time.
function parseDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00`);
}

export function formatDate(isoDate: string): string {
  const date = parseDate(isoDate);
  const isThisYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: isThisYear ? undefined : "numeric",
  });
}

// Negative once the day has passed.
export function daysUntil(isoDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // Rounded because a daylight-saving change makes a day 23 or 25 hours long.
  return Math.round((parseDate(isoDate).getTime() - today.getTime()) / 86_400_000);
}
