function dateOffset(date: string): string {
  const probe = new Date(`${date}T12:00:00.000Z`);
  const offset = new Intl.DateTimeFormat("en", {
    timeZone: "Africa/Tunis",
    timeZoneName: "longOffset",
  })
    .formatToParts(probe)
    .find((part) => part.type === "timeZoneName")?.value;

  if (!offset) {
    throw new Error(`Could not determine Africa/Tunis offset for ${date}.`);
  }

  return offset.replace("GMT", "") || "+00:00";
}

function nextDate(date: string): string {
  const parts = date.split("-").map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  if (year === undefined || month === undefined || day === undefined) {
    throw new Error("A valid date is required.");
  }
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return next.toISOString().slice(0, 10);
}

export function tunisDateRange(from: string, to: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) {
    throw new Error("A valid inclusive date range is required.");
  }

  const endDate = nextDate(to);
  return {
    start: new Date(`${from}T00:00:00${dateOffset(from)}`).toISOString(),
    endExclusive: new Date(`${endDate}T00:00:00${dateOffset(endDate)}`).toISOString(),
  };
}

/** Today's date in Africa/Tunis as YYYY-MM-DD. */
export function tunisToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Tunis",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Shift a YYYY-MM-DD date by a whole number of days. */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) {
    throw new Error("A valid date is required.");
  }
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** Inclusive number of days in a YYYY-MM-DD range. */
export function daysInRange(from: string, to: string): number {
  return (
    Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000) + 1
  );
}

/**
 * Inclusive date range for a dashboard period, plus the previous range of the
 * same length used for "vs. previous period".
 */
export function periodRange(
  period: "today" | "week" | "month" | "custom",
  custom: { from: string; to: string },
  today = tunisToday(),
) {
  const current =
    period === "custom"
      ? custom
      : period === "week"
        ? { from: addDays(today, -6), to: today }
        : period === "month"
          ? { from: `${today.slice(0, 7)}-01`, to: today }
          : { from: today, to: today };
  const length = daysInRange(current.from, current.to);
  const previous = { from: addDays(current.from, -length), to: addDays(current.from, -1) };
  return { current, previous };
}

/** Monday of the week containing a YYYY-MM-DD date. */
export function mondayOf(date: string) {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, -((weekday + 6) % 7));
}

/** First day of the month, shifted by a number of months. */
export function monthStart(date: string, shift = 0) {
  const [year, month] = date.split("-").map(Number);
  return new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1 + shift, 1)).toISOString().slice(0, 10);
}
