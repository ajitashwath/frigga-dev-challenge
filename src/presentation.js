// A calendar date has no local time. Keep parsing and formatting in the same zone.
const calendar = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(date) {
  return calendar.format(new Date(date + "T00:00:00Z"));
}

export function compareJobs(a, b, sort) {
  const primary =
    sort === "Company A–Z"
      ? a.company.localeCompare(b.company)
      : a.date.localeCompare(b.date) * (sort === "Newest first" ? -1 : 1);
  return primary || a._id.localeCompare(b._id);
}
