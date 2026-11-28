/**
 * Kalendarz dni roboczych (Polska). Raport analityczny wskazuje, że część zmienności
 * miesiąc do miesiąca jest efektem kalendarzowym, więc wskaźniki „na dzień roboczy”
 * liczymy z faktycznej liczby dni roboczych, a nie z liczby dni w miesiącu.
 */

/** Algorytm Meeusa/Jonesa/Butchera — niedziela wielkanocna dla danego roku. */
const easterSunday = (year: number): Date => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
};

const addDays = (date: Date, days: number): Date => new Date(date.getTime() + days * 86_400_000);

const toKey = (date: Date): string =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;

const holidayCache = new Map<number, Set<string>>();

export const polishHolidays = (year: number): Set<string> => {
  const cached = holidayCache.get(year);
  if (cached) return cached;

  const easter = easterSunday(year);
  const fixed: Array<[number, number]> = [
    [1, 1],
    [1, 6],
    [5, 1],
    [5, 3],
    [8, 15],
    [11, 1],
    [11, 11],
    [12, 25],
    [12, 26],
  ];

  const days = new Set<string>();
  for (const [month, day] of fixed) days.add(toKey(new Date(Date.UTC(year, month - 1, day))));
  days.add(toKey(easter));
  days.add(toKey(addDays(easter, 1)));
  days.add(toKey(addDays(easter, 49)));
  days.add(toKey(addDays(easter, 60)));

  holidayCache.set(year, days);
  return days;
};

const workingDayCache = new Map<string, number>();

/** Liczba dni roboczych (pon.–pt. z wyłączeniem świąt ustawowo wolnych) w miesiącu. */
export const workingDaysInMonth = (year: number, month: number): number => {
  const cacheKey = `${year}-${month}`;
  const cached = workingDayCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const holidays = polishHolidays(year);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  let count = 0;
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(Date.UTC(year, month - 1, day));
    const weekday = date.getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    if (holidays.has(toKey(date))) continue;
    count += 1;
  }

  workingDayCache.set(cacheKey, count);
  return count;
};
