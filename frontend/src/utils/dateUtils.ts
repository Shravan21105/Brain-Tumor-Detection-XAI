/**
 * Standardized Indian Standard Time (IST) Date/Time formatting
 * Timezone: Asia/Kolkata (UTC+05:30)
 * Example format: "16 Oct 2026, 10:35 PM IST"
 */

/**
 * Normalizes an input date to ensure timezone-awareness.
 * If the input is a naive ISO string like "2026-10-16T17:15:00",
 * appends "Z" so it is correctly parsed as UTC instead of local browser time.
 */
function parseToUTCDate(dateInput: string | Date | null | undefined): Date | null {
  if (!dateInput) return null;
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? null : dateInput;
  }
  let str = String(dateInput).trim();
  if (!str) return null;

  // If string contains no timezone offset or Z, treat as UTC
  if (!str.endsWith('Z') && !str.includes('+') && !str.includes('-0') && !str.includes('+0') && str.includes('T')) {
    str += 'Z';
  }
  const date = new Date(str);
  return isNaN(date.getTime()) ? null : date;
}

export function formatISTDateTime(dateInput: string | Date | null | undefined, includeZone: boolean = false): string {
  const date = parseToUTCDate(dateInput);
  if (!date) return 'N/A';

  try {
    const formatted = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);

    return includeZone ? `${formatted} IST` : formatted;
  } catch {
    return 'N/A';
  }
}

export function formatISTDate(dateInput: string | Date | null | undefined): string {
  const date = parseToUTCDate(dateInput);
  if (!date) return 'N/A';

  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return 'N/A';
  }
}

export function formatISTTime(dateInput: string | Date | null | undefined): string {
  const date = parseToUTCDate(dateInput);
  if (!date) return 'N/A';

  try {
    const timeStr = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);

    return `${timeStr} IST`;
  } catch {
    return 'N/A';
  }
}
