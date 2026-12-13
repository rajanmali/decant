// Days are plain "2026-03-02" strings: a wear has a date, not a time.

// Today where the visitor is. Only the browser knows this, so do not call it on the server.
export function localToday() {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

// "2026-03-02" -> "Monday, 2 March 2026". Read and written as UTC, so the day cannot shift.
export const formatDay = (day: string) =>
  new Intl.DateTimeFormat("en-AU", { dateStyle: "full", timeZone: "UTC" }).format(new Date(day));
