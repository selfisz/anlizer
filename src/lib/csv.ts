import type { MonthEntry, MonthMetrics, RegionId } from '@/types';
import { MONTH_NAMES, REGION_LABELS } from '@/data/seed';
import { formatNumber, parsePlNumber } from './format';

const DELIMITER = ';';

const escapeCell = (value: string): string => (/[";\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

const TABLE_HEADERS = [
  'Rejon',
  'Rok',
  'Miesiąc',
  'PROWIZYJNE',
  'BEZPROWIZYJNE',
  'RAZEM',
  'ZWROTY',
  'RAZEM WSZYSTKO',
  'ZDP',
  'Netto',
  'Śr. wartość przelewu',
  'Stopa zwrotów [%]',
  'Zwroty na przelew',
  'Udział bezprowizyjnych [%]',
  'Dni robocze',
  'RAZEM / dzień roboczy',
  'Dynamika RAZEM m/m [%]',
  'Niepełny',
];

/** Eksport widoku tabelarycznego — separator średnik i przecinek dziesiętny (Excel PL). */
export const rowsToCsv = (rows: MonthMetrics[]): string => {
  const lines = [TABLE_HEADERS.join(DELIMITER)];
  for (const row of rows) {
    lines.push(
      [
        REGION_LABELS[row.region],
        String(row.year),
        MONTH_NAMES[row.month - 1],
        formatNumber(row.commission),
        formatNumber(row.noCommission),
        formatNumber(row.total),
        formatNumber(row.refunds),
        formatNumber(row.grandTotal),
        String(row.transfers),
        formatNumber(row.net),
        formatNumber(row.avgTransfer),
        formatNumber(row.refundRate),
        formatNumber(row.refundsPerTransfer),
        formatNumber(row.noCommissionShare, 3),
        String(row.workingDays),
        formatNumber(row.totalPerWorkingDay),
        row.totalMoM === null ? '' : formatNumber(row.totalMoM, 2),
        row.incomplete ? 'tak' : 'nie',
      ]
        .map((cell) => escapeCell(cell.replace(/\u00a0/g, ' ')))
        .join(DELIMITER),
    );
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
};

export const downloadCsv = (filename: string, content: string): void => {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const CSV_TEMPLATE = [
  'rejon;rok;miesiac;prowizyjne;bezprowizyjne;zwroty;zdp',
  'Rejon I;2026;12;1 300 000,00;12 500,50;48 000,00;610',
  'Rejon II;2026;12;1 420 000,00;9 300,00;75 000,00;640',
].join('\r\n');

export interface ImportResult {
  entries: MonthEntry[];
  errors: string[];
  skipped: number;
}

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

const HEADER_ALIASES: Record<string, string[]> = {
  region: ['rejon', 'region'],
  year: ['rok', 'year'],
  month: ['miesiac', 'month'],
  commission: ['prowizyjne', 'commission'],
  noCommission: ['bezprowizyjne', 'nocommission'],
  total: ['razem', 'total'],
  refunds: ['zwroty', 'refunds'],
  grandTotal: ['razemwszystko', 'grandtotal'],
  transfers: ['zdp', 'liczbaprzelewow', 'transfers'],
  incomplete: ['niepelny', 'niepelne', 'incomplete'],
};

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

const parseRegion = (value: string): RegionId | null => {
  const normalized = normalizeHeader(value);
  if (['rejoni', 'ri', 'r1', 'i', '1'].includes(normalized)) return 'R1';
  if (['rejonii', 'rii', 'r2', 'ii', '2'].includes(normalized)) return 'R2';
  return null;
};

const parseMonth = (value: string): number | null => {
  const trimmed = value.trim();
  const numeric = Number(trimmed);
  if (Number.isInteger(numeric) && numeric >= 1 && numeric <= 12) return numeric;
  const normalized = normalizeHeader(trimmed);
  const index = MONTH_NAMES.findIndex((name) => normalizeHeader(name) === normalized);
  return index >= 0 ? index + 1 : null;
};

/**
 * Import CSV. Rozpoznaje separatory `;`, `,` i tabulator, polskie i angielskie nagłówki,
 * kwoty w formacie polskim oraz opcjonalne kolumny kontrolne RAZEM i RAZEM WSZYSTKO.
 */
export const parseCsv = (text: string): ImportResult => {
  const errors: string[] = [];
  const entries: MonthEntry[] = [];
  let skipped = 0;

  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '');

  if (lines.length < 2) {
    return { entries, errors: ['Plik nie zawiera wierszy z danymi.'], skipped };
  }

  const delimiter = detectDelimiter(lines[0]);
  const headers = splitLine(lines[0], delimiter).map(normalizeHeader);

  const columnIndex = (field: keyof typeof HEADER_ALIASES): number =>
    headers.findIndex((header) => HEADER_ALIASES[field].includes(header));

  const indices = {
    region: columnIndex('region'),
    year: columnIndex('year'),
    month: columnIndex('month'),
    commission: columnIndex('commission'),
    noCommission: columnIndex('noCommission'),
    total: columnIndex('total'),
    refunds: columnIndex('refunds'),
    grandTotal: columnIndex('grandTotal'),
    transfers: columnIndex('transfers'),
    incomplete: columnIndex('incomplete'),
  };

  const required: Array<[string, number]> = [
    ['rejon', indices.region],
    ['miesiac', indices.month],
    ['prowizyjne', indices.commission],
    ['bezprowizyjne', indices.noCommission],
    ['zwroty', indices.refunds],
    ['zdp', indices.transfers],
  ];
  const missing = required.filter(([, index]) => index < 0).map(([name]) => name);
  if (missing.length > 0) {
    return {
      entries,
      errors: [`Brakuje wymaganych kolumn: ${missing.join(', ')}.`],
      skipped: lines.length - 1,
    };
  }

  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitLine(lines[i], delimiter);
    const lineNumber = i + 1;

    const region = parseRegion(cells[indices.region] ?? '');
    const month = parseMonth(cells[indices.month] ?? '');
    const commission = parsePlNumber(cells[indices.commission] ?? '');
    const noCommission = parsePlNumber(cells[indices.noCommission] ?? '');
    const refunds = parsePlNumber(cells[indices.refunds] ?? '');
    const transfers = parsePlNumber(cells[indices.transfers] ?? '');
    const year = indices.year >= 0 ? parsePlNumber(cells[indices.year] ?? '') : 2026;

    if (region === null) {
      errors.push(`Wiersz ${lineNumber}: nierozpoznany rejon „${cells[indices.region] ?? ''}”.`);
      skipped += 1;
      continue;
    }
    if (month === null) {
      errors.push(`Wiersz ${lineNumber}: nierozpoznany miesiąc „${cells[indices.month] ?? ''}”.`);
      skipped += 1;
      continue;
    }
    if (commission === null || noCommission === null || refunds === null || transfers === null) {
      errors.push(`Wiersz ${lineNumber}: nieprawidłowa wartość liczbowa.`);
      skipped += 1;
      continue;
    }

    const resolvedYear = year === null ? 2026 : Math.round(year);
    const declaredTotal = indices.total >= 0 ? (parsePlNumber(cells[indices.total] ?? '') ?? undefined) : undefined;
    const declaredGrandTotal =
      indices.grandTotal >= 0 ? (parsePlNumber(cells[indices.grandTotal] ?? '') ?? undefined) : undefined;
    const incompleteRaw = indices.incomplete >= 0 ? normalizeHeader(cells[indices.incomplete] ?? '') : '';

    entries.push({
      id: `${region}-${resolvedYear}-${String(month).padStart(2, '0')}`,
      region,
      year: resolvedYear,
      month,
      commission,
      noCommission,
      refunds,
      transfers: Math.round(transfers),
      declaredTotal,
      declaredGrandTotal,
      incomplete: ['tak', 'true', '1', 'yes'].includes(incompleteRaw) ? true : undefined,
    });
  }

  return { entries, errors, skipped };
};
