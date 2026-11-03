const daySeconds = 86400;
export const maximumImportDays = 91;

export function localCalendarDate(timestamp, timeZone) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone, calendar: "gregory", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date(timestamp * 1000));
  const part = (type) => parts.find((item) => item.type === type).value;
  return `${part("year").padStart(4, "0")}-${part("month")}-${part("day")}`;
}

function calendarDay(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new Error("Choose valid start and end message dates.");
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (year < 1970 || date.toISOString().slice(0, 10) !== value)
    throw new Error("Choose real calendar dates from 1970 onward.");
  return date.getTime() / 1000;
}

// Calendar days, not elapsed hours: DST must not change the inclusive count.
export function maximumImportEndDate(startDate) {
  const firstDay = calendarDay(startDate);
  return new Date((firstDay + (maximumImportDays - 1) * daySeconds) * 1000).toISOString().slice(0, 10);
}

function firstSecondOnOrAfter(date, utcSecond, timeZone) {
  let lower = utcSecond - daySeconds * 2;
  let upper = utcSecond + daySeconds * 2;
  while (lower < upper) {
    const middle = Math.floor((lower + upper) / 2);
    if (localCalendarDate(middle, timeZone) < date) lower = middle + 1;
    else upper = middle;
  }
  return lower;
}

export function importDateRange(startDate, endDate, timeZone, now = Date.now()) {
  const firstDay = calendarDay(startDate);
  const lastDay = calendarDay(endDate);
  if (startDate > endDate) throw new Error("End date must be on or after start date.");
  if (endDate > maximumImportEndDate(startDate))
    throw new Error("Choose at most 91 days per download request, including both dates. Use separate requests for longer periods.");
  const today = localCalendarDate(Math.floor(now / 1000), timeZone);
  if (endDate > today) throw new Error("Historical imports cannot include future message dates.");
  const since = firstSecondOnOrAfter(startDate, firstDay, timeZone);
  if (localCalendarDate(since, timeZone) !== startDate)
    throw new Error("The selected start date did not exist in this timezone.");
  const nextDay = new Date((lastDay + daySeconds) * 1000).toISOString().slice(0, 10);
  const before = Math.min(firstSecondOnOrAfter(nextDay, lastDay + daySeconds, timeZone),
    Math.floor(now / 1000));
  if (before <= since) throw new Error("Wait for a complete monitoring second before importing today.");
  return { startDate, endDate, timeZone, since, before };
}
