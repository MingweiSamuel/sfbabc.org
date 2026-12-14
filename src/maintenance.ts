const PACIFIC_TIME_ZONE = "America/Los_Angeles";
const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;

const pacificDateTime = new Intl.DateTimeFormat("en-US", {
  timeZone: PACIFIC_TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
  hourCycle: "h23",
});

const pacificDate = new Intl.DateTimeFormat("en-US", {
  timeZone: PACIFIC_TIME_ZONE,
  year: "numeric",
  month: "short",
  day: "numeric",
});

export function parseSheetDate(value: string | undefined): Date | null {
  const text = value?.trim();
  if (!text) return null;

  if (/(?:Z|[+-]\d\d:?\d\d)$/i.test(text)) {
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const match = text.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([AP]M))?)?$/i,
  );
  const isoMatch = text.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  const dateParts = match
    ? {
        year: +match[3]!,
        month: +match[1]!,
        day: +match[2]!,
        hour: +(match[4] || 0) % 12 + (/pm/i.test(match[7] || "") ? 12 : 0),
        minute: +(match[5] || 0),
        second: +(match[6] || 0),
      }
    : isoMatch
      ? {
          year: +isoMatch[1]!,
          month: +isoMatch[2]!,
          day: +isoMatch[3]!,
          hour: +(isoMatch[4] || 0),
          minute: +(isoMatch[5] || 0),
          second: +(isoMatch[6] || 0),
        }
      : null;
  if (!dateParts) return null;

  const wallTime = Date.UTC(
    dateParts.year,
    dateParts.month - 1,
    dateParts.day,
    dateParts.hour,
    dateParts.minute,
    dateParts.second,
  );
  const normalized = new Date(wallTime);
  if (
    normalized.getUTCFullYear() !== dateParts.year ||
    normalized.getUTCMonth() + 1 !== dateParts.month ||
    normalized.getUTCDate() !== dateParts.day ||
    normalized.getUTCHours() !== dateParts.hour ||
    normalized.getUTCMinutes() !== dateParts.minute ||
    normalized.getUTCSeconds() !== dateParts.second
  ) {
    return null;
  }

  let timestamp = wallTime;
  for (let i = 0; i < 2; i++) {
    const parts = Object.fromEntries(
      pacificDateTime
        .formatToParts(timestamp)
        .filter(({ type }) => "literal" !== type)
        .map(({ type, value }) => [type, +value]),
    );
    const representedWallTime = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    );
    timestamp += wallTime - representedWallTime;
  }

  const finalParts = Object.fromEntries(
    pacificDateTime
      .formatToParts(timestamp)
      .filter(({ type }) => "literal" !== type)
      .map(({ type, value }) => [type, +value]),
  );
  if (
    Number(finalParts.year) !== dateParts.year ||
    Number(finalParts.month) !== dateParts.month ||
    Number(finalParts.day) !== dateParts.day ||
    Number(finalParts.hour) !== dateParts.hour ||
    Number(finalParts.minute) !== dateParts.minute ||
    Number(finalParts.second) !== dateParts.second
  ) {
    return null;
  }

  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatCheckedLast(date: Date, now = new Date()): string {
  const elapsed = now.getTime() - date.getTime();
  if (!Number.isFinite(elapsed)) return "";
  if (elapsed < 0 || elapsed >= WEEK_IN_MS) {
    return pacificDate.format(date);
  }

  const minutes = Math.floor(elapsed / (60 * 1000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;

  const days = Math.floor(hours / 24);
  return `${days} ${1 === days ? "day" : "days"} ago`;
}
