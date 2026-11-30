import type { MonthEntry, RegionId } from '@/types';
import { MONTH_NAMES, REGION_LABELS } from '@/data/seed';

export interface YearMonthCoverage {
  year: number;
  region: RegionId;
  presentMonths: number[];
  missingMonths: number[];
  hasDecember: boolean;
  incompleteMonths: number[];
}

export interface YearCoverageSummary {
  year: number;
  byRegion: YearMonthCoverage[];
  /** Czy w zbiorze jest jakikolwiek wiersz z previousYear */
  hasPriorYear: boolean;
  priorYear: number;
  /** Miesiące wspólne obu lat (do YoY) — puste gdy brak prior */
  yoyComparableMonths: number[];
  decemberStatus: 'present' | 'missing' | 'incomplete';
  message: string;
}

const monthsFor = (entries: MonthEntry[], region: RegionId, year: number): number[] =>
  [
    ...new Set(
      entries.filter((e) => e.region === region && e.year === year).map((e) => e.month),
    ),
  ].sort((a, b) => a - b);

export const buildYearCoverage = (entries: MonthEntry[], year: number): YearCoverageSummary => {
  const priorYear = year - 1;
  const hasPriorYear = entries.some((e) => e.year === priorYear);
  const regions: RegionId[] = ['R1', 'R2'];

  const byRegion: YearMonthCoverage[] = regions.map((region) => {
    const presentMonths = monthsFor(entries, region, year);
    const missingMonths = Array.from({ length: 12 }, (_, i) => i + 1).filter(
      (m) => !presentMonths.includes(m),
    );
    const incompleteMonths = entries
      .filter((e) => e.region === region && e.year === year && e.incomplete)
      .map((e) => e.month);
    return {
      year,
      region,
      presentMonths,
      missingMonths,
      hasDecember: presentMonths.includes(12),
      incompleteMonths,
    };
  });

  const bothHaveDecember = byRegion.every((r) => r.hasDecember);
  const anyDecemberIncomplete = entries.some(
    (e) => e.year === year && e.month === 12 && e.incomplete,
  );
  const decemberStatus: YearCoverageSummary['decemberStatus'] = !bothHaveDecember
    ? 'missing'
    : anyDecemberIncomplete
      ? 'incomplete'
      : 'present';

  let yoyComparableMonths: number[] = [];
  if (hasPriorYear) {
    const cur = new Set(
      entries.filter((e) => e.year === year).map((e) => e.month),
    );
    const prev = new Set(
      entries.filter((e) => e.year === priorYear).map((e) => e.month),
    );
    yoyComparableMonths = [...cur].filter((m) => prev.has(m)).sort((a, b) => a - b);
  }

  const missingLabels = [
    ...new Set(byRegion.flatMap((r) => r.missingMonths.map((m) => MONTH_NAMES[m - 1]))),
  ];

  const parts: string[] = [];
  if (!hasPriorYear) {
    parts.push(
      `Brak danych za ${priorYear} — YoY niedostępne (sezonowość vs one-off nierozstrzygalne).`,
    );
  } else if (yoyComparableMonths.length === 0) {
    parts.push(`Są wpisy ${priorYear}, ale brak wspólnych miesięcy z ${year} do porównania YoY.`);
  } else {
    parts.push(
      `YoY: wspólne miesiące ${yoyComparableMonths.map((m) => MONTH_NAMES[m - 1]).join(', ')}.`,
    );
  }

  if (decemberStatus === 'missing') {
    parts.push(
      `Grudzień ${year} nieobecny w seedzie (${REGION_LABELS.R1}/${REGION_LABELS.R2}) — rok niepełny.`,
    );
  } else if (decemberStatus === 'incomplete') {
    parts.push(`Grudzień ${year} oznaczony jako niepełny.`);
  }

  if (missingLabels.length > 0 && decemberStatus === 'missing') {
    const extra = missingLabels.filter((l) => l !== 'Grudzień');
    if (extra.length > 0) {
      parts.push(`Brakuje też: ${extra.join(', ')}.`);
    }
  }

  return {
    year,
    byRegion,
    hasPriorYear,
    priorYear,
    yoyComparableMonths,
    decemberStatus,
    message: parts.join(' '),
  };
};

export interface YoyMonthPoint {
  month: number;
  label: string;
  /** null gdy brak jednej ze stron */
  r1Current: number | null;
  r1Prior: number | null;
  r2Current: number | null;
  r2Prior: number | null;
}

/** Punkty YoY dla prowizyjnych — puste, gdy brak prior year. */
export const buildYoyCommissionPoints = (
  entries: MonthEntry[],
  year: number,
): YoyMonthPoint[] => {
  const coverage = buildYearCoverage(entries, year);
  if (!coverage.hasPriorYear) return [];

  const pick = (region: RegionId, y: number, month: number): number | null => {
    const row = entries.find((e) => e.region === region && e.year === y && e.month === month);
    return row ? row.commission : null;
  };

  const months =
    coverage.yoyComparableMonths.length > 0
      ? coverage.yoyComparableMonths
      : Array.from({ length: 12 }, (_, i) => i + 1);

  return months.map((month) => ({
    month,
    label: MONTH_NAMES[month - 1],
    r1Current: pick('R1', year, month),
    r1Prior: pick('R1', year - 1, month),
    r2Current: pick('R2', year, month),
    r2Prior: pick('R2', year - 1, month),
  }));
};
