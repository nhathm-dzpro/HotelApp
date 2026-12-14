export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

export function toIsoDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayIso(): string {
  return toIsoDateString(new Date());
}

export function addDaysIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toIsoDateString(date);
}

export function addDaysToIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return toIsoDateString(date);
}

export function diffDaysIso(startIso: string, endIso: string): number {
  const start = new Date(`${startIso}T00:00:00Z`).getTime();
  const end = new Date(`${endIso}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
}

export function formatTimeHHMM(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDateTimeShort(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const time = formatTimeHHMM(isoString);
  const localIso = toIsoDateString(date);
  return `${time} · ${formatShortDate(localIso)}`;
}

export function formatBookingDateRange(
  checkIn: string,
  checkOut: string,
  bookingType?: 'OVERNIGHT' | 'HOURLY',
): string {
  if (bookingType === 'HOURLY') {
    const startDate = new Date(checkIn);
    if (!Number.isNaN(startDate.getTime())) {
      const localDateIso = toIsoDateString(startDate);
      return `${formatTimeHHMM(checkIn)} – ${formatTimeHHMM(checkOut)} · ${formatShortDate(localDateIso)}`;
    }
  }
  return `${formatShortDate(checkIn.slice(0, 10))} – ${formatShortDate(checkOut.slice(0, 10))}`;
}

export function addHoursToTimeSlot(
  timeSlot: string,
  hours: number,
): { time: string; nextDay: boolean } {
  const [hhRaw, mmRaw] = timeSlot.split(':').map(Number);
  const totalMinutes = (hhRaw || 0) * 60 + (mmRaw || 0) + hours * 60;
  const nextDay = totalMinutes >= 24 * 60;
  const wrapped = totalMinutes % (24 * 60);
  const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const mm = String(wrapped % 60).padStart(2, '0');
  return { time: `${hh}:${mm}`, nextDay };
}

export function buildLocalDateTimeIso(isoDate: string, timeSlot: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = timeSlot.split(':').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
  return dt.toISOString();
}
