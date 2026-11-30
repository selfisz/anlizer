import type { RegionId } from '@/types';

/** Region assignment for employee activity reports. Null = poza rejonami. */
export type EmployeeRegion = RegionId | null;

export interface ActivityCount {
  name: string;
  count: number;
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
  /**
   * Kod odczytany z tytułu raportu.
   * Dla BRGV tytuł był ucięty na zdjęciu — kod przypisany jako jedyny
   * z listy rejonów bez potwierdzonego zdjęcia (dane z ae00…jpg).
   */
  codeConfidence: 'exact' | 'inferred';
  sourceNote?: string;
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
    codeConfidence: 'exact',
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
    codeConfidence: 'exact',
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
    codeConfidence: 'exact',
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
    codeConfidence: 'exact',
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
    codeConfidence: 'exact',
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
    codeConfidence: 'exact',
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
    codeConfidence: 'exact',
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
    codeConfidence: 'inferred',
    sourceNote:
      'Tytuł raportu ucięty na zdjęciu (ae00…). Kod BRGV przypisany jako jedyny z listy RII bez potwierdzonego odczytu; liczby z raportu Razem 3172.',
    total: 3172,
    activities: [
      { name: 'Automatyczne ustalenie majątku zobowiązanego', count: 17 },
      // Na zdjęciu wiersz 2 wyglądał jak krótka pozycja „doręczenie…” (1) —
      // analogicznie do BYWT/BYZZ: zarządzenie zabezpieczenia.
      { name: 'Doręczenie odpisu zarządzenia zabezpieczenia', count: 1 },
      { name: 'Doręczenie odpisu tytułu wykonawczego', count: 10 },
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
    codeConfidence: 'exact',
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
    codeConfidence: 'exact',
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
    codeConfidence: 'exact',
    total: 2124,
    activities: [
      { name: 'Doręczenie odpisu tytułu wykonawczego', count: 2113 },
      { name: 'Ustalenie informacji o zobowiązanym', count: 10 },
      { name: 'Zajęcie rachunku bankowego', count: 1 },
    ],
  }),
];

export const employeesByTotalDesc = (): EmployeeActivityReport[] =>
  [...EMPLOYEE_REPORTS].sort((a, b) => b.total - a.total || a.code.localeCompare(b.code, 'pl'));

export const findEmployee = (code: string): EmployeeActivityReport | undefined =>
  EMPLOYEE_REPORTS.find((row) => row.code === code);

export const regionKey = (region: EmployeeRegion): 'R1' | 'R2' | 'OUT' => {
  if (region === 'R1') return 'R1';
  if (region === 'R2') return 'R2';
  return 'OUT';
};

export const allActivityNames = (): string[] => {
  const names = new Set<string>();
  for (const emp of EMPLOYEE_REPORTS) {
    for (const row of emp.activities) names.add(row.name);
  }
  return [...names].sort((a, b) => a.localeCompare(b, 'pl'));
};

export interface ActivityMixRow {
  name: string;
  count: number;
  share: number;
}

export const activityMix = (emp: EmployeeActivityReport): ActivityMixRow[] =>
  [...emp.activities]
    .map((row) => ({
      name: row.name,
      count: row.count,
      share: emp.total > 0 ? (row.count / emp.total) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pl'));

export interface TeamActivitySummary {
  name: string;
  count: number;
  employees: number;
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
    .map(([name, value]) => ({ name, ...value }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pl'));
};
