const MONTHS_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

const DAYS_SHORT_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DAYS_FULL_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export function toLocalDateISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

export function addDaysISO(baseDate: Date, offsetDays: number): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays);
  return toLocalDateISO(d);
}

export function formatTimeShort(timeStr: string): string {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr || 0);
  if (Number.isNaN(h)) return timeStr;
  const period = h >= 12 ? 'p. m.' : 'a. m.';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatTimeInput(timeStr: string): string {
  if (!timeStr) return '18:00';
  return timeStr.slice(0, 5);
}

export function formatDateLong(isoDate: string): string {
  const d = parseLocalDate(isoDate);
  const dayName = DAYS_FULL_ES[d.getDay()];
  const monthName = MONTHS_ES[d.getMonth()];
  return `${dayName.charAt(0).toUpperCase() + dayName.slice(1)}, ${d.getDate()} de ${monthName} de ${d.getFullYear()}`;
}

export function formatDateBadge(isoDate: string): { day: string; monthShort: string; weekday: string } {
  const d = parseLocalDate(isoDate);
  return {
    day: String(d.getDate()).padStart(2, '0'),
    monthShort: MONTHS_ES[d.getMonth()].slice(0, 3).toUpperCase(),
    weekday: DAYS_SHORT_ES[d.getDay()],
  };
}

export function formatMonthYear(year: number, monthIndex: number): string {
  const name = MONTHS_ES[monthIndex];
  return `${name.charAt(0).toUpperCase() + name.slice(1)} ${year}`;
}

export function isUpcomingActivity(isoDate: string): boolean {
  return isoDate >= toLocalDateISO();
}

export function getMonthGridDays(year: number, monthIndex: number): { dateISO: string; inMonth: boolean; dayNum: number }[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: { dateISO: string; inMonth: boolean; dayNum: number }[] = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = new Date(year, monthIndex, -i);
    cells.push({ dateISO: toLocalDateISO(d), inMonth: false, dayNum: d.getDate() });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthIndex, day);
    cells.push({ dateISO: toLocalDateISO(d), inMonth: true, dayNum: day });
  }

  const remaining = (7 - (cells.length % 7)) % 7;
  for (let i = 1; i <= remaining; i++) {
    const d = new Date(year, monthIndex + 1, i);
    cells.push({ dateISO: toLocalDateISO(d), inMonth: false, dayNum: d.getDate() });
  }

  return cells;
}

export function getWeekDays(referenceDate: Date): { dateISO: string; dayName: string; dayNum: number; monthShort: string }[] {
  const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - referenceDate.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return {
      dateISO: toLocalDateISO(d),
      dayName: DAYS_SHORT_ES[d.getDay()],
      dayNum: d.getDate(),
      monthShort: MONTHS_ES[d.getMonth()].slice(0, 3),
    };
  });
}

export function daysUntil(isoDate: string): number {
  const today = parseLocalDate(toLocalDateISO());
  const target = parseLocalDate(isoDate);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}
