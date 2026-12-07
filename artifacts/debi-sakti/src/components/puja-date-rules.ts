export function formatLocalDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  if (
    date.getFullYear() !== year
    || date.getMonth() !== month - 1
    || date.getDate() !== day
  ) return null;
  return date;
}

export function addCalendarMonthsClamped(date: Date, months: number) {
  const targetMonth = new Date(date.getFullYear(), date.getMonth() + months, 1, 12);
  const lastDayOfTargetMonth = new Date(
    targetMonth.getFullYear(),
    targetMonth.getMonth() + 1,
    0,
    12,
  ).getDate();
  return new Date(
    targetMonth.getFullYear(),
    targetMonth.getMonth(),
    Math.min(date.getDate(), lastDayOfTargetMonth),
    12,
  );
}

export function getMaximumPujaDate(today = new Date()) {
  return formatLocalDateKey(addCalendarMonthsClamped(today, 3));
}

export function getMinimumPujaDate(today = new Date()) {
  return formatLocalDateKey(today);
}

export const specialPujaCalendarConfig = {
  weeklySpecialWeekdays: [2, 6] as const,
  // Future approved festival or occasion dates can be added here.
  additionalSpecialDates: [] as readonly string[],
};

export function isSpecialPujaDate(value: string) {
  const date = parseCalendarDate(value);
  return date !== null && (
    specialPujaCalendarConfig.weeklySpecialWeekdays.includes(date.getDay() as 2 | 6)
    || specialPujaCalendarConfig.additionalSpecialDates.includes(value)
  );
}

export function isWithinPujaBookingWindow(value: string, minimumDate: string, maximumDate: string) {
  return parseCalendarDate(value) !== null && value >= minimumDate && value <= maximumDate;
}

export function getProvisionalSpecialDayPrice(regularPrice: number) {
  return Math.ceil(regularPrice * 1.5);
}
