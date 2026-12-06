function parseCalendarDate(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : new Date(value);
  if (!value) return null;
  const input = /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? `${value}T12:00:00` : value;
  const date = new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function localDateKey(value) {
  const date = parseCalendarDate(value);
  if (!date) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function getCalendarWeekStart(value) {
  const date = parseCalendarDate(value) || new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date;
}

export function getCalendarWeekDates(weekStart) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + index);
    return date;
  });
}

export function shiftCalendarWeek(weekStart, amount) {
  const date = new Date(weekStart);
  date.setDate(date.getDate() + amount * 7);
  return date;
}
