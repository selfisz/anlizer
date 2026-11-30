import type { RegionId } from '@/types';

/** Region assignment for employee activity reports. Null = poza rejonami. */
export type EmployeeRegion = RegionId | null;

export interface ActivityCount {
  name: string;
  count: number;
  /**
   * Opcjonalny rozkład miesięczny (klucze 1–12).
   * Seed I–XI nie ma dat miesięcznych — pole pojawia się po imporcie/edycji.
   * Suma byMonth może być częściowa względem count.
   */
  byMonth?: Partial<Record<number, number>>;
}

export interface EmployeeActivityReport {
  code: string;
  /** R1 / R2 / null (poza rejonami) */
  region: EmployeeRegion;
  periodFrom: string;
  periodTo: string;
  activities: ActivityCount[];
  /** Razem z raportu źródłowego */
  total: number;
}

export const EMPLOYEE_PERIOD = {
  from: '01.01.2026',
  to: '30.11.2026',
} as const;

export const EMPLOYEE_REGION_LABELS: Record<'R1' | 'R2' | 'OUT', string> = {
  R1: 'Rejon I',
  R2: 'Rejon II',
  OUT: 'Poza rejonami',
};

const period = {
  periodFrom: EMPLOYEE_PERIOD.from,
  periodTo: EMPLOYEE_PERIOD.to,
} as const;

/** Suma kontroli — musi zgadzać się z polem total. */
const sumActivities = (activities: ActivityCount[]): number =>
  activities.reduce((acc, row) => acc + row.count, 0);

const report = (
  partial: Omit<EmployeeActivityReport, 'periodFrom' | 'periodTo'> &
    Partial<Pick<EmployeeActivityReport, 'periodFrom' | 'periodTo'>>,
): EmployeeActivityReport => {
  const entry: EmployeeActivityReport = {
    ...period,
    ...partial,
  };
  const summed = sumActivities(entry.activities);
  if (summed !== entry.total) {
    throw new Error(
      `Niespójność danych ${entry.code}: suma czynności ${summed} ≠ Razem ${entry.total}`,
    );
  }
  return entry;
};

/**
 * Zestawienia czynności 01.01.2026–30.11.2026 z raportów PDF (zdjęcia ekranu).
 * Regiony: RI = BYWT, BYZZ, EWTY, BKZC; RII = HAZO, BKTE, EWUA, BRGV;
 * poza rejonami = FUGK, EXFX, EWTZ.
 */
export const EMPLOYEE_REPORTS: EmployeeActivityReport[] = [
  report({
    code: 'BYWT',
    region: 'R1',
    total: 5555,
    activities: [
      { name: 'Automatyczne ustalenie majątku zobowiązanego', count: 249 },
      { name: 'Doręczenie odpisu tytułu wykonawczego', count: 19 },
      { name: 'Doręczenie odpisu zarządzenia zabezpieczenia', count: 1 },
      { name: 'Przekazanie kwoty kosztów egzekucyjnych przez komornika sądowego', count: 83 },
      { name: 'Relacja o niemożności dokonania czynności egzekucyjnych', count: 41 },
      { name: 'Sporządzenie protokołu o stanie majątkowym', count: 3 },
      { name: 'Sporządzenie protokołu o stanie majątkowym w urzędzie', count: 8 },
      { name: 'Ustalenie informacji o zobowiązanym', count: 278 },
      { name: 'Wpłata kwoty przez zobowiązanego', count: 69 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi po wszczęciu', count: 1072 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi przed wszczęciem', count: 37 },
      { name: 'Wpłata po wyegzekwowaniu zaległości', count: 22 },
      { name: 'Zajęcie innych wierzytelności', count: 99 },
      { name: 'Zajęcie innych wierzytelności - JPK', count: 104 },
      { name: 'Zajęcie praw z papierów wartościowych zapisanych na rachunku', count: 2 },
      { name: 'Zajęcie rachunku bankowego', count: 3107 },
      { name: 'Zajęcie wynagrodzenia za pracę', count: 154 },
      { name: 'Zajęcie świadczeń z ubezpieczenia społecznego', count: 207 },
    ],
  }),
  report({
    code: 'BYZZ',
    region: 'R1',
    total: 2543,
    activities: [
      { name: 'Automatyczne ustalenie majątku zobowiązanego', count: 123 },
      { name: 'Doręczenie odpisu tytułu wykonawczego', count: 17 },
      { name: 'Doręczenie odpisu zarządzenia zabezpieczenia', count: 1 },
      { name: 'Pobranie należności w urzędzie', count: 5 },
      { name: 'Przekazanie kwoty kosztów egzekucyjnych przez komornika sądowego', count: 132 },
      { name: 'Relacja o niemożności dokonania czynności egzekucyjnych', count: 17 },
      { name: 'Sporządzenie protokołu o stanie majątkowym', count: 3 },
      { name: 'Sporządzenie protokołu o stanie majątkowym w urzędzie', count: 1 },
      { name: 'Ustalenie informacji o zobowiązanym', count: 1 },
      { name: 'Wpłata kwoty przez zobowiązanego', count: 168 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi po wszczęciu', count: 826 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi przed wszczęciem', count: 41 },
      { name: 'Wpłata po wyegzekwowaniu zaległości', count: 47 },
      { name: 'Zajęcie innych wierzytelności', count: 71 },
      { name: 'Zajęcie innych wierzytelności - JPK', count: 49 },
      { name: 'Zajęcie rachunku bankowego', count: 940 },
      { name: 'Zajęcie wynagrodzenia za pracę', count: 59 },
      { name: 'Zajęcie świadczeń z ubezpieczenia społecznego', count: 42 },
    ],
  }),
  report({
    code: 'EWTY',
    region: 'R1',
    total: 2236,
    activities: [
      { name: 'Automatyczne ustalenie majątku zobowiązanego', count: 2 },
      { name: 'Doręczenie odpisu tytułu wykonawczego', count: 7 },
      { name: 'Odbiór ruchomości', count: 2 },
      { name: 'Ogłoszenie licytacji', count: 3 },
      { name: 'Pobranie należności w urzędzie', count: 8 },
      { name: 'Przekazanie kwoty kosztów egzekucyjnych przez komornika sądowego', count: 166 },
      { name: 'Relacja o niemożności dokonania czynności egzekucyjnych', count: 178 },
      { name: 'Sporządzenie protokołu o stanie majątkowym', count: 9 },
      { name: 'Sporządzenie protokołu o stanie majątkowym w urzędzie', count: 9 },
      { name: 'Sprzedaż na licytacji', count: 2 },
      { name: 'Ustalenie informacji o zobowiązanym', count: 356 },
      { name: 'Wpłata kwoty przez zobowiązanego', count: 240 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi po wszczęciu', count: 496 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi przed wszczęciem', count: 26 },
      { name: 'Wpłata po wyegzekwowaniu zaległości', count: 97 },
      { name: 'Zajęcie innych wierzytelności', count: 36 },
      { name: 'Zajęcie innych wierzytelności - JPK', count: 33 },
      { name: 'Zajęcie praw z papierów wartościowych zapisanych na rachunku', count: 1 },
      { name: 'Zajęcie rachunku bankowego', count: 506 },
      { name: 'Zajęcie ruchomości', count: 7 },
      { name: 'Zajęcie wynagrodzenia za pracę', count: 28 },
      { name: 'Zajęcie świadczeń z ubezpieczenia społecznego', count: 24 },
    ],
  }),
  report({
    code: 'BKZC',
    region: 'R1',
    total: 4170,
    activities: [
      { name: 'Automatyczne ustalenie majątku zobowiązanego', count: 972 },
      { name: 'Doręczenie odpisu tytułu wykonawczego', count: 11 },
      { name: 'Pobranie należności w urzędzie', count: 2 },
      { name: 'Przekazanie kwoty kosztów egzekucyjnych przez komornika sądowego', count: 218 },
      { name: 'Relacja o niemożności dokonania czynności egzekucyjnych', count: 108 },
      { name: 'Sporządzenie protokołu o stanie majątkowym', count: 4 },
      { name: 'Sporządzenie protokołu o stanie majątkowym w urzędzie', count: 7 },
      { name: 'Ustalenie informacji o zobowiązanym', count: 146 },
      { name: 'Wpłata kwoty przez zobowiązanego', count: 307 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi po wszczęciu', count: 1159 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi przed wszczęciem', count: 42 },
      { name: 'Wpłata po wyegzekwowaniu zaległości', count: 116 },
      { name: 'Zajęcie innych wierzytelności', count: 22 },
      { name: 'Zajęcie innych wierzytelności - JPK', count: 25 },
      { name: 'Zajęcie rachunku bankowego', count: 937 },
      { name: 'Zajęcie ruchomości', count: 1 },
      { name: 'Zajęcie wynagrodzenia za pracę', count: 44 },
      { name: 'Zajęcie świadczeń z ubezpieczenia społecznego', count: 49 },
    ],
  }),
  report({
    code: 'HAZO',
    region: 'R2',
    total: 10856,
    activities: [
      { name: 'Automatyczne ustalenie majątku zobowiązanego', count: 6806 },
      { name: 'Doręczenie odpisu tytułu wykonawczego', count: 6 },
      { name: 'Odbiór ruchomości', count: 1 },
      { name: 'Pobranie należności w urzędzie', count: 6 },
      { name: 'Przekazanie kwoty kosztów egzekucyjnych przez komornika sądowego', count: 137 },
      { name: 'Przekazanie kwoty na ratalne rozliczenie kosztów egzekucyjnych', count: 2 },
      { name: 'Relacja o niemożności dokonania czynności egzekucyjnych', count: 14 },
      { name: 'Sporządzenie protokołu o stanie majątkowym w urzędzie', count: 3 },
      { name: 'Ustalenie informacji o zobowiązanym', count: 70 },
      { name: 'Wpłata kwoty przez zobowiązanego', count: 241 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi po wszczęciu', count: 866 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi przed wszczęciem', count: 27 },
      { name: 'Wpłata po wyegzekwowaniu zaległości', count: 106 },
      { name: 'Zajęcie innych wierzytelności', count: 88 },
      { name: 'Zajęcie innych wierzytelności - JPK', count: 183 },
      { name: 'Zajęcie praw z papierów wartościowych zapisanych na rachunku', count: 2 },
      { name: 'Zajęcie rachunku bankowego', count: 2167 },
      // W raporcie dwie linie „Zajęcie ruchomości” (1 + 9) — scalone.
      { name: 'Zajęcie ruchomości', count: 10 },
      { name: 'Zajęcie wynagrodzenia za pracę', count: 59 },
      { name: 'Zajęcie świadczeń z ubezpieczenia społecznego', count: 62 },
    ],
  }),
  report({
    code: 'BKTE',
    region: 'R2',
    total: 3591,
    activities: [
      { name: 'Doręczenie odpisu tytułu wykonawczego', count: 23 },
      { name: 'Pobranie należności w urzędzie', count: 3 },
      { name: 'Przekazanie kwoty kosztów egzekucyjnych przez komornika sądowego', count: 103 },
      { name: 'Relacja o niemożności dokonania czynności egzekucyjnych', count: 20 },
      { name: 'Sporządzenie protokołu o stanie majątkowym', count: 3 },
      { name: 'Sporządzenie protokołu o stanie majątkowym w urzędzie', count: 7 },
      { name: 'Ustalenie informacji o zobowiązanym', count: 50 },
      { name: 'Wpłata kwoty przez zobowiązanego', count: 209 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi po wszczęciu', count: 1293 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi przed wszczęciem', count: 80 },
      { name: 'Wpłata po wyegzekwowaniu zaległości', count: 106 },
      { name: 'Zajęcie innych wierzytelności', count: 16 },
      { name: 'Zajęcie innych wierzytelności - JPK', count: 29 },
      { name: 'Zajęcie rachunku bankowego', count: 1349 },
      { name: 'Zajęcie wynagrodzenia za pracę', count: 140 },
      { name: 'Zajęcie świadczeń z ubezpieczenia społecznego', count: 160 },
    ],
  }),
  report({
    code: 'EWUA',
    region: 'R2',
    total: 3052,
    activities: [
      { name: 'Automatyczne ustalenie majątku zobowiązanego', count: 1 },
      { name: 'Doręczenie odpisu tytułu wykonawczego', count: 5 },
      { name: 'Pobranie należności w urzędzie', count: 5 },
      { name: 'Przekazanie kwoty kosztów egzekucyjnych przez komornika sądowego', count: 113 },
      { name: 'Relacja o niemożności dokonania czynności egzekucyjnych', count: 33 },
      { name: 'Sporządzenie protokołu o stanie majątkowym', count: 12 },
      { name: 'Sporządzenie protokołu o stanie majątkowym w urzędzie', count: 9 },
      { name: 'Ustalenie informacji o zobowiązanym', count: 29 },
      { name: 'Wpłata kwoty przez zobowiązanego', count: 202 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi po wszczęciu', count: 943 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi przed wszczęciem', count: 16 },
      { name: 'Wpłata po wyegzekwowaniu zaległości', count: 89 },
      { name: 'Zajęcie innych wierzytelności', count: 58 },
      { name: 'Zajęcie innych wierzytelności - JPK', count: 42 },
      { name: 'Zajęcie rachunku bankowego', count: 1153 },
      { name: 'Zajęcie ruchomości', count: 1 },
      { name: 'Zajęcie wynagrodzenia za pracę', count: 260 },
      { name: 'Zajęcie świadczeń z ubezpieczenia społecznego', count: 81 },
    ],
  }),
  report({
    code: 'BRGV',
    region: 'R2',
    total: 3172,
    activities: [
      { name: 'Automatyczne ustalenie majątku zobowiązanego', count: 17 },
      // Dwie linie w raporcie o tej samej nazwie (1 + 10) — scalone.
      { name: 'Doręczenie odpisu tytułu wykonawczego', count: 11 },
      { name: 'Ogłoszenie licytacji', count: 4 },
      { name: 'Pobranie należności w urzędzie', count: 8 },
      { name: 'Przekazanie kwoty kosztów egzekucyjnych przez komornika sądowego', count: 104 },
      { name: 'Przeksięgowanie uzyskanej kwoty', count: 1 },
      { name: 'Relacja o niemożności dokonania czynności egzekucyjnych', count: 81 },
      { name: 'Sporządzenie protokołu o stanie majątkowym', count: 18 },
      { name: 'Sporządzenie protokołu o stanie majątkowym w urzędzie', count: 16 },
      { name: 'Sprzedaż z wolnej ręki', count: 1 },
      { name: 'Ustalenie informacji o zobowiązanym', count: 64 },
      { name: 'Wpłata kwoty przez zobowiązanego', count: 192 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi po wszczęciu', count: 940 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi przed wszczęciem', count: 43 },
      { name: 'Wpłata po wyegzekwowaniu zaległości', count: 91 },
      { name: 'Zajęcie innych wierzytelności', count: 64 },
      { name: 'Zajęcie innych wierzytelności - JPK', count: 67 },
      { name: 'Zajęcie rachunku bankowego', count: 1274 },
      { name: 'Zajęcie ruchomości', count: 2 },
      { name: 'Zajęcie wynagrodzenia za pracę', count: 96 },
      { name: 'Zajęcie świadczeń z ubezpieczenia społecznego', count: 78 },
    ],
  }),
  report({
    code: 'FUGK',
    region: null,
    total: 471,
    activities: [
      { name: 'Doręczenie odpisu tytułu wykonawczego', count: 4 },
      { name: 'Naliczenie opłaty manipulacyjnej', count: 162 },
      { name: 'Ustalenie informacji o zobowiązanym', count: 243 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi po wszczęciu', count: 1 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi przed wszczęciem', count: 1 },
      { name: 'Wystawienie zawiadomienia o ponownym wszczęciu egzekucji', count: 2 },
      { name: 'Zajęcie innych wierzytelności', count: 1 },
      { name: 'Zajęcie rachunku bankowego', count: 33 },
      { name: 'Zajęcie wynagrodzenia za pracę', count: 23 },
      { name: 'Zajęcie świadczeń z ubezpieczenia społecznego', count: 1 },
    ],
  }),
  report({
    code: 'EXFX',
    region: null,
    total: 208,
    activities: [
      { name: 'Naliczenie opłaty manipulacyjnej', count: 3 },
      { name: 'Ogłoszenie sprzedaży nieruchomości', count: 6 },
      { name: 'Przeksięgowanie uzyskanej kwoty', count: 3 },
      { name: 'Ustalenie informacji o zobowiązanym', count: 31 },
      { name: 'Wpłata kwoty przez zobowiązanego', count: 7 },
      { name: 'Wpłata kwoty przez zobowiązanego wierzycielowi po wszczęciu', count: 104 },
      { name: 'Wycena rzeczoznawcy (biegłego)', count: 1 },
      { name: 'Zajęcie nieruchomości', count: 49 },
      { name: 'Zajęcie rachunku bankowego', count: 3 },
      { name: 'Zajęcie wynagrodzenia za pracę', count: 1 },
    ],
  }),
  report({
    code: 'EWTZ',
    region: null,
    total: 2124,
    activities: [
      { name: 'Doręczenie odpisu tytułu wykonawczego', count: 2113 },
      { name: 'Ustalenie informacji o zobowiązanym', count: 10 },
      { name: 'Zajęcie rachunku bankowego', count: 1 },
    ],
  }),
];

/**
 * Koszyk kasowy — czynności z wpływem na kwoty rejonu (prowizyjne / RAZEM / bezprowizyjne).
 * „Wpłata … wierzycielowi po/przed wszczęciem” jest świadomie poza koszykiem:
 * poza systemem, niepełne kwoty — rejestrujemy tylko sztukę, zero zł rejonowych.
 * „Wpłata po wyegzekwowaniu zaległości” wliczana jako kasowa (brak sprzecznej reguły).
 */
export const CASH_IMPACT_ACTIVITY_NAMES = [
  'Pobranie należności w urzędzie',
  'Wpłata kwoty przez zobowiązanego',
  'Wpłata po wyegzekwowaniu zaległości',
  'Zajęcie innych wierzytelności',
  'Zajęcie innych wierzytelności - JPK',
  'Zajęcie praw z papierów wartościowych zapisanych na rachunku',
  'Zajęcie rachunku bankowego',
  'Zajęcie ruchomości',
  'Zajęcie wynagrodzenia za pracę',
  'Zajęcie świadczeń z ubezpieczenia społecznego',
] as const;

const CASH_IMPACT_SET = new Set<string>(CASH_IMPACT_ACTIVITY_NAMES);

export const isCashImpactActivity = (name: string): boolean => CASH_IMPACT_SET.has(name);

/** Pełne nazwy wpłat wierzycielowi — poza systemem, zero zł rejonowych. */
export const WPLATA_WIERZYCIELOWI_NAMES = [
  'Wpłata kwoty przez zobowiązanego wierzycielowi po wszczęciu',
  'Wpłata kwoty przez zobowiązanego wierzycielowi przed wszczęciem',
] as const;

/** Krótka etykieta UI: sztuka w rejestrze, zero wpływu na kwoty rejonu. */
export const ZERO_DEPT_AMOUNT_NOTE = '0 zł · poza sys.';

for (const name of WPLATA_WIERZYCIELOWI_NAMES) {
  if (CASH_IMPACT_SET.has(name)) {
    throw new Error(`Wpłata wierzycielowi nie może być w koszyku kasowym: ${name}`);
  }
}

/**
 * Filtr „tylko zajęcia” — nazwa zawiera „zajęcie” (np. Zajęcie rachunku…).
 * Osobny od koszyka kasowego: nie obejmuje Wpłaty przez zobowiązanego ani Pobrania należności.
 * Obejmuje też zajęcia poza koszykiem (np. Zajęcie nieruchomości u EXFX).
 */
export const isZajecieActivity = (name: string): boolean =>
  name.toLocaleLowerCase('pl').includes('zajęcie');

export const zajecieCount = (emp: EmployeeActivityReport): number =>
  emp.activities.reduce((sum, row) => (isZajecieActivity(row.name) ? sum + row.count : sum), 0);

/**
 * Widok „tylko zajęcia” — kopie raportów z filtrowanymi czynnościami.
 * Nie mutuje źródła (ustalenia majątku zostają w danych do wyszukiwania).
 */
export const withZajeciaOnlyView = (
  reports: EmployeeActivityReport[],
): EmployeeActivityReport[] =>
  reports.map((emp) => {
    const activities = emp.activities.filter((row) => isZajecieActivity(row.name));
    return {
      ...emp,
      activities,
      total: activities.reduce((sum, row) => sum + row.count, 0),
    };
  });

export interface CashImpactBreakdown {
  cash: number;
  other: number;
  total: number;
  cashShare: number;
  otherShare: number;
}

export const cashImpactBreakdown = (emp: EmployeeActivityReport): CashImpactBreakdown => {
  let cash = 0;
  for (const row of emp.activities) {
    if (isCashImpactActivity(row.name)) cash += row.count;
  }
  const other = emp.total - cash;
  return {
    cash,
    other,
    total: emp.total,
    cashShare: emp.total > 0 ? (cash / emp.total) * 100 : 0,
    otherShare: emp.total > 0 ? (other / emp.total) * 100 : 0,
  };
};

/** Automatyczne ustalenie majątku — zaniża % kasowy przy dużym absolutzie (HAZO). */
export const USTALENIE_MAJATKU_NAME = 'Automatyczne ustalenie majątku zobowiązanego';

/**
 * Wpłaty wierzycielowi po/przed wszczęciem — poza naszym systemem, niepełne kwoty.
 * Rejestrujemy czynność (sztuki), zero wpływu na prowizyjne, RAZEM, bezprowizyjne i koszyk kasowy.
 */
export const isWplataWierzycielowi = (name: string): boolean =>
  name.toLocaleLowerCase('pl').includes('wierzycielowi');

/** Badge wpływu: kasowa | 0 zł · poza sys. | pozostała */
export const activityImpactBadge = (name: string): string => {
  if (isCashImpactActivity(name)) return 'kasowa';
  if (isWplataWierzycielowi(name)) return ZERO_DEPT_AMOUNT_NOTE;
  return 'pozostała';
};

export const countActivityByName = (emp: EmployeeActivityReport, name: string): number => {
  const row = emp.activities.find((a) => a.name === name);
  return row?.count ?? 0;
};

export const countWplatyWierzycielowi = (emp: EmployeeActivityReport): number =>
  emp.activities.reduce(
    (sum, row) => (isWplataWierzycielowi(row.name) ? sum + row.count : sum),
    0,
  );

/**
 * Scorecard osoby (P1.2b): udział + absolut kasowy oraz osobno ustalenia majątku
 * i wpłaty wierzycielowi (sztuki poza sys., 0 zł rejonowych) — bez jednego zwycięzcy „Razem”.
 */
export interface EmployeeScorecard {
  cash: number;
  cashShare: number;
  other: number;
  total: number;
  ustaleniaMajatku: number;
  ustaleniaShare: number;
  wplatyWierzycielowi: number;
  wplatyWierzycielowiShare: number;
}

export const employeeScorecard = (emp: EmployeeActivityReport): EmployeeScorecard => {
  const b = cashImpactBreakdown(emp);
  const ustaleniaMajatku = countActivityByName(emp, USTALENIE_MAJATKU_NAME);
  const wplatyWierzycielowi = countWplatyWierzycielowi(emp);
  const total = emp.total;
  return {
    cash: b.cash,
    cashShare: b.cashShare,
    other: b.other,
    total,
    ustaleniaMajatku,
    ustaleniaShare: total > 0 ? (ustaleniaMajatku / total) * 100 : 0,
    wplatyWierzycielowi,
    wplatyWierzycielowiShare: total > 0 ? (wplatyWierzycielowi / total) * 100 : 0,
  };
};

export interface EmployeeCashStats extends EmployeeActivityReport {
  cash: number;
  other: number;
  cashShare: number;
  otherShare: number;
}

export const withCashImpact = (emp: EmployeeActivityReport): EmployeeCashStats => {
  const b = cashImpactBreakdown(emp);
  return { ...emp, cash: b.cash, other: b.other, cashShare: b.cashShare, otherShare: b.otherShare };
};

export const employeesByTotalDesc = (
  reports: EmployeeActivityReport[] = EMPLOYEE_REPORTS,
): EmployeeActivityReport[] =>
  [...reports].sort((a, b) => b.total - a.total || a.code.localeCompare(b.code, 'pl'));

export const employeesByCashShareDesc = (
  reports: EmployeeActivityReport[] = EMPLOYEE_REPORTS,
): EmployeeCashStats[] =>
  reports
    .map(withCashImpact)
    .sort(
      (a, b) => b.cashShare - a.cashShare || b.cash - a.cash || a.code.localeCompare(b.code, 'pl'),
    );

export const findEmployee = (
  code: string,
  reports: EmployeeActivityReport[] = EMPLOYEE_REPORTS,
): EmployeeActivityReport | undefined => reports.find((row) => row.code === code);

export const regionKey = (region: EmployeeRegion): 'R1' | 'R2' | 'OUT' => {
  if (region === 'R1') return 'R1';
  if (region === 'R2') return 'R2';
  return 'OUT';
};

export const allActivityNames = (
  reports: EmployeeActivityReport[] = EMPLOYEE_REPORTS,
): string[] => {
  const names = new Set<string>();
  for (const emp of reports) {
    for (const row of emp.activities) names.add(row.name);
  }
  return [...names].sort((a, b) => a.localeCompare(b, 'pl'));
};

/** Czy raport ma jakikolwiek rozkład miesięczny czynności. */
export const hasMonthlyActivityBreakdown = (reports: EmployeeActivityReport[]): boolean =>
  reports.some((emp) => emp.activities.some((a) => a.byMonth && Object.keys(a.byMonth).length > 0));


export interface ActivityMixRow {
  name: string;
  count: number;
  share: number;
  cashImpact: boolean;
}

export const activityMix = (emp: EmployeeActivityReport): ActivityMixRow[] =>
  [...emp.activities]
    .map((row) => ({
      name: row.name,
      count: row.count,
      share: emp.total > 0 ? (row.count / emp.total) * 100 : 0,
      cashImpact: isCashImpactActivity(row.name),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pl'));

export interface TeamActivitySummary {
  name: string;
  count: number;
  employees: number;
  cashImpact: boolean;
}

export const teamActivityTotals = (reports: EmployeeActivityReport[]): TeamActivitySummary[] => {
  const map = new Map<string, { count: number; employees: number }>();
  for (const emp of reports) {
    for (const row of emp.activities) {
      const prev = map.get(row.name) ?? { count: 0, employees: 0 };
      prev.count += row.count;
      prev.employees += 1;
      map.set(row.name, prev);
    }
  }
  return [...map.entries()]
    .map(([name, value]) => ({ name, ...value, cashImpact: isCashImpactActivity(name) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pl'));
};

export interface RegionCashSummary {
  key: 'R1' | 'R2' | 'OUT';
  employees: number;
  total: number;
  cash: number;
  other: number;
  cashShare: number;
}

/** Agregat rejonu: sumy, koszyk kasowy, zajęcia (nazwa) i średnie na osobę. */
export interface RegionActivityRollup extends RegionCashSummary {
  zajecia: number;
  zajeciaShare: number;
  totalPerPerson: number;
  cashPerPerson: number;
  zajeciaPerPerson: number;
}

const emptyRegionCash = (key: 'R1' | 'R2' | 'OUT'): RegionCashSummary => ({
  key,
  employees: 0,
  total: 0,
  cash: 0,
  other: 0,
  cashShare: 0,
});

export const regionCashSummaries = (
  reports: EmployeeActivityReport[] = EMPLOYEE_REPORTS,
): RegionCashSummary[] => {
  const buckets: Record<'R1' | 'R2' | 'OUT', RegionCashSummary> = {
    R1: emptyRegionCash('R1'),
    R2: emptyRegionCash('R2'),
    OUT: emptyRegionCash('OUT'),
  };
  for (const emp of reports) {
    const key = regionKey(emp.region);
    const b = cashImpactBreakdown(emp);
    const bucket = buckets[key];
    bucket.employees += 1;
    bucket.total += b.total;
    bucket.cash += b.cash;
    bucket.other += b.other;
  }
  for (const bucket of Object.values(buckets)) {
    bucket.cashShare = bucket.total > 0 ? (bucket.cash / bucket.total) * 100 : 0;
  }
  return [buckets.R1, buckets.R2, buckets.OUT];
};

export const regionActivityRollups = (
  reports: EmployeeActivityReport[] = EMPLOYEE_REPORTS,
): RegionActivityRollup[] => {
  const buckets: Record<'R1' | 'R2' | 'OUT', RegionActivityRollup> = {
    R1: { ...emptyRegionCash('R1'), zajecia: 0, zajeciaShare: 0, totalPerPerson: 0, cashPerPerson: 0, zajeciaPerPerson: 0 },
    R2: { ...emptyRegionCash('R2'), zajecia: 0, zajeciaShare: 0, totalPerPerson: 0, cashPerPerson: 0, zajeciaPerPerson: 0 },
    OUT: { ...emptyRegionCash('OUT'), zajecia: 0, zajeciaShare: 0, totalPerPerson: 0, cashPerPerson: 0, zajeciaPerPerson: 0 },
  };
  for (const emp of reports) {
    const key = regionKey(emp.region);
    const b = cashImpactBreakdown(emp);
    const bucket = buckets[key];
    bucket.employees += 1;
    bucket.total += b.total;
    bucket.cash += b.cash;
    bucket.other += b.other;
    bucket.zajecia += zajecieCount(emp);
  }
  for (const bucket of Object.values(buckets)) {
    bucket.cashShare = bucket.total > 0 ? (bucket.cash / bucket.total) * 100 : 0;
    bucket.zajeciaShare = bucket.total > 0 ? (bucket.zajecia / bucket.total) * 100 : 0;
    const n = bucket.employees;
    bucket.totalPerPerson = n > 0 ? bucket.total / n : 0;
    bucket.cashPerPerson = n > 0 ? bucket.cash / n : 0;
    bucket.zajeciaPerPerson = n > 0 ? bucket.zajecia / n : 0;
  }
  return [buckets.R1, buckets.R2, buckets.OUT];
};

/** Top typów czynności w rejonie (pełny mix albo tylko zajęcia / kasowe). */
export const regionTopActivities = (
  reports: EmployeeActivityReport[],
  opts: { limit?: number; zajeciaOnly?: boolean; cashOnly?: boolean } = {},
): Array<{ name: string; count: number; employees: number; cashImpact: boolean }> => {
  const { limit = 6, zajeciaOnly = false, cashOnly = false } = opts;
  return teamActivityTotals(reports)
    .filter((row) => {
      if (zajeciaOnly && !isZajecieActivity(row.name)) return false;
      if (cashOnly && !row.cashImpact) return false;
      return true;
    })
    .slice(0, limit);
};

/** Suma koszyka kasowego po nazwach czynności (dla porównania struktury). */
export const cashBasketByName = (
  reports: EmployeeActivityReport[],
): Array<{ name: string; count: number; employees: number }> =>
  teamActivityTotals(reports)
    .filter((row) => row.cashImpact)
    .map(({ name, count, employees }) => ({ name, count, employees }));

export const activityCountFor = (emp: EmployeeActivityReport, activityName: string): number =>
  emp.activities.find((row) => row.name === activityName)?.count ?? 0;

export interface ActivityLeaderboardRow extends EmployeeCashStats {
  activityCount: number;
  /** Udział tej czynności w sumie czynności pracownika */
  activityShareOfPerson: number;
  /** Udział w sumie tej czynności w podanym zbiorze */
  activityShareOfTeam: number;
}

/**
 * Ranking osób wg liczby wybranej czynności (domyślnie malejąco).
 * Osoby z zerem zostają na końcu — widać kto w ogóle nie robi tej czynności.
 */
export const employeesByActivityDesc = (
  activityName: string,
  reports: EmployeeActivityReport[] = EMPLOYEE_REPORTS,
): ActivityLeaderboardRow[] => {
  const teamTotal = reports.reduce((sum, emp) => sum + activityCountFor(emp, activityName), 0);
  return reports
    .map((emp) => {
      const base = withCashImpact(emp);
      const activityCount = activityCountFor(emp, activityName);
      return {
        ...base,
        activityCount,
        activityShareOfPerson: emp.total > 0 ? (activityCount / emp.total) * 100 : 0,
        activityShareOfTeam: teamTotal > 0 ? (activityCount / teamTotal) * 100 : 0,
      };
    })
    .sort(
      (a, b) =>
        b.activityCount - a.activityCount ||
        b.cashShare - a.cashShare ||
        a.code.localeCompare(b.code, 'pl'),
    );
};

/** Opcje rankingu: najpierw koszyk kasowy (ważniejsze pierwsze), potem inne z danych. */
export const leaderboardActivityOptions = (
  reports: EmployeeActivityReport[] = EMPLOYEE_REPORTS,
): Array<{ name: string; count: number; cashImpact: boolean }> => {
  const totals = teamActivityTotals(reports);
  const byName = new Map(totals.map((row) => [row.name, row]));
  const cashOrdered = CASH_IMPACT_ACTIVITY_NAMES.map((name) => {
    const row = byName.get(name);
    return {
      name,
      count: row?.count ?? 0,
      cashImpact: true as const,
    };
  }).filter((row) => row.count > 0);
  const others = totals
    .filter((row) => !row.cashImpact)
    .map((row) => ({ name: row.name, count: row.count, cashImpact: false as const }));
  return [...cashOrdered, ...others];
};

export const DEFAULT_LEADERBOARD_ACTIVITY = 'Zajęcie rachunku bankowego';
