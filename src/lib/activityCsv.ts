import type { ActivityCount, EmployeeActivityReport, EmployeeRegion } from '@/data/employees';
import { EMPLOYEE_PERIOD } from '@/data/employees';
import { parsePlNumber } from '@/lib/format';

const DELIMITER = ';';

const escapeCell = (value: string): string =>
  /[";\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

const normalizeHeader = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/\u00a0/g, ' ')
    .replace(/[ąĄ]/g, 'a')
    .replace(/[ćĆ]/g, 'c')
    .replace(/[ęĘ]/g, 'e')
    .replace(/[łŁ]/g, 'l')
    .replace(/[ńŃ]/g, 'n')
    .replace(/[óÓ]/g, 'o')
    .replace(/[śŚ]/g, 's')
    .replace(/[źŹżŻ]/g, 'z')
    .replace(/[^a-z0-9]/g, '');

const splitLine = (line: string, delimiter: string): string[] => {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      cells.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells;
};

const detectDelimiter = (headerLine: string): string => {
  const candidates = [';', ',', '\t'];
  return candidates.reduce((best, candidate) => {
    const count = headerLine.split(candidate).length;
    return count > headerLine.split(best).length ? candidate : best;
  }, ';');
};

const parseRegion = (value: string): EmployeeRegion | undefined => {
  const n = normalizeHeader(value);
  if (['rejoni', 'ri', 'r1', 'i', '1'].includes(n)) return 'R1';
  if (['rejonii', 'rii', 'r2', 'ii', '2'].includes(n)) return 'R2';
  if (['poza', 'out', 'null', 'exfx', 'brak', ''].includes(n)) return null;
  return undefined;
};

export const ACTIVITIES_CSV_TEMPLATE = [
  'kod;rejon;czynność;liczba;miesiac;okres_od;okres_do',
  'BYWT;Rejon I;Zajęcie rachunku bankowego;250;9;01.01.2026;30.11.2026',
  'BYWT;Rejon I;Zajęcie rachunku bankowego;280;10;01.01.2026;30.11.2026',
  'HAZO;Rejon II;Wpłata kwoty przez zobowiązanego;40;;01.01.2026;30.11.2026',
].join('\r\n');

export interface ActivityImportResult {
  reports: EmployeeActivityReport[];
  errors: string[];
  skipped: number;
}

/**
 * Import CSV czynności.
 * Format długi: jeden wiersz = kod × czynność [× miesiąc].
 * Wiersze z tym samym kodem i czynnością (różne miesiące) są scalane do byMonth.
 */
export const parseActivitiesCsv = (text: string): ActivityImportResult => {
  const errors: string[] = [];
  let skipped = 0;

  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '');

  if (lines.length < 2) {
    return { reports: [], errors: ['Plik nie zawiera wierszy z danymi.'], skipped: 0 };
  }

  const delimiter = detectDelimiter(lines[0]);
  const headers = splitLine(lines[0], delimiter).map(normalizeHeader);

  const idx = (aliases: string[]): number => headers.findIndex((h) => aliases.includes(h));
  const iCode = idx(['kod', 'code', 'pracownik', 'employee']);
  const iRegion = idx(['rejon', 'region']);
  const iName = idx(['czynnosc', 'nazwa', 'activity', 'name']);
  const iCount = idx(['liczba', 'count', 'szt', 'sztuki']);
  const iMonth = idx(['miesiac', 'month']);
  const iFrom = idx(['okresod', 'periodfrom', 'od']);
  const iTo = idx(['okresdo', 'periodto', 'do']);

  if (iCode < 0 || iName < 0 || iCount < 0) {
    return {
      reports: [],
      errors: ['Brakuje wymaganych kolumn: kod, czynność, liczba.'],
      skipped: lines.length - 1,
    };
  }

  type Acc = {
    region: EmployeeRegion;
    periodFrom: string;
    periodTo: string;
    activities: Map<string, { count: number; byMonth: Partial<Record<number, number>> }>;
  };
  const byCode = new Map<string, Acc>();

  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitLine(lines[i], delimiter);
    const lineNumber = i + 1;
    const code = (cells[iCode] ?? '').trim().toUpperCase();
    const name = (cells[iName] ?? '').trim();
    const count = parsePlNumber(cells[iCount] ?? '');
    if (!code || !name || count === null || count < 0) {
      errors.push(`Wiersz ${lineNumber}: nieprawidłowy kod, czynność lub liczba.`);
      skipped += 1;
      continue;
    }

    let region: EmployeeRegion = null;
    if (iRegion >= 0) {
      const parsed = parseRegion(cells[iRegion] ?? '');
      if (parsed === undefined) {
        errors.push(`Wiersz ${lineNumber}: nierozpoznany rejon.`);
        skipped += 1;
        continue;
      }
      region = parsed;
    }

    let month: number | null = null;
    if (iMonth >= 0 && (cells[iMonth] ?? '').trim() !== '') {
      const m = parsePlNumber(cells[iMonth] ?? '');
      if (m === null || !Number.isInteger(m) || m < 1 || m > 12) {
        errors.push(`Wiersz ${lineNumber}: miesiąc musi być 1–12.`);
        skipped += 1;
        continue;
      }
      month = Math.round(m);
    }

    const periodFrom =
      iFrom >= 0 && (cells[iFrom] ?? '').trim() ? (cells[iFrom] ?? '').trim() : EMPLOYEE_PERIOD.from;
    const periodTo =
      iTo >= 0 && (cells[iTo] ?? '').trim() ? (cells[iTo] ?? '').trim() : EMPLOYEE_PERIOD.to;

    let acc = byCode.get(code);
    if (!acc) {
      acc = { region, periodFrom, periodTo, activities: new Map() };
      byCode.set(code, acc);
    } else if (iRegion >= 0) {
      acc.region = region;
    }

    const prev = acc.activities.get(name) ?? { count: 0, byMonth: {} };
    if (month !== null) {
      prev.byMonth[month] = (prev.byMonth[month] ?? 0) + Math.round(count);
      prev.count = Object.values(prev.byMonth).reduce<number>((s, v) => s + (v ?? 0), 0);
    } else {
      prev.count += Math.round(count);
    }
    acc.activities.set(name, prev);
  }

  const reports: EmployeeActivityReport[] = [...byCode.entries()].map(([code, acc]) => {
    const activities: ActivityCount[] = [...acc.activities.entries()].map(([name, row]) => {
      const hasMonth = Object.keys(row.byMonth).length > 0;
      return {
        name,
        count: row.count,
        ...(hasMonth ? { byMonth: row.byMonth } : {}),
      };
    });
    const total = activities.reduce((s, a) => s + a.count, 0);
    return {
      code,
      region: acc.region,
      periodFrom: acc.periodFrom,
      periodTo: acc.periodTo,
      activities,
      total,
    };
  });

  return { reports, errors, skipped };
};

/** Eksport długi: wiersz na czynność; jeśli jest byMonth — osobny wiersz na miesiąc. */
export const activitiesToCsv = (reports: EmployeeActivityReport[]): string => {
  const header = ['kod', 'rejon', 'czynność', 'liczba', 'miesiac', 'okres_od', 'okres_do'].join(DELIMITER);
  const lines = [header];
  const regionLabel = (r: EmployeeRegion): string =>
    r === 'R1' ? 'Rejon I' : r === 'R2' ? 'Rejon II' : 'Poza';

  for (const emp of reports) {
    for (const act of emp.activities) {
      const months = act.byMonth ? Object.keys(act.byMonth).map(Number).sort((a, b) => a - b) : [];
      if (months.length > 0) {
        for (const m of months) {
          lines.push(
            [
              emp.code,
              regionLabel(emp.region),
              act.name,
              String(act.byMonth?.[m] ?? 0),
              String(m),
              emp.periodFrom,
              emp.periodTo,
            ]
              .map((c) => escapeCell(c))
              .join(DELIMITER),
          );
        }
      } else {
        lines.push(
          [emp.code, regionLabel(emp.region), act.name, String(act.count), '', emp.periodFrom, emp.periodTo]
            .map((c) => escapeCell(c))
            .join(DELIMITER),
        );
      }
    }
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
};
