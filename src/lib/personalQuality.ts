import {
  employeeScorecard,
  type EmployeeActivityReport,
  type EmployeeRegion,
  type EmployeeScorecard,
} from '@/data/employees';

export interface PersonalQualityRow extends EmployeeScorecard {
  code: string;
  region: EmployeeRegion;
  /** Rankingi 1-based po każdej kolumnie (wyżej = lepiej dla cash; niżej = „ostrożniej” dla wierzyciel 0 zł / ustalenia). */
  rankCashShare: number;
  rankCashAbs: number;
  rankCreditorShare: number;
  rankAssetShare: number;
}

export type PersonalQualitySortKey =
  | 'cashShare'
  | 'cash'
  | 'wplatyWierzycielowiShare'
  | 'ustaleniaShare'
  | 'code';

/**
 * Raport jakości egzekucji osobowej — 4 kolumny, zero jednego zwycięzcy.
 * (a) udział kasowy (b) absolut kasowy (c) udział wpłat wierzycielowi (d) udział ustaleń majątku.
 */
export const buildPersonalQualityRows = (
  reports: EmployeeActivityReport[],
  opts: { regionOnly?: boolean } = {},
): PersonalQualityRow[] => {
  const source = opts.regionOnly
    ? reports.filter((r) => r.region === 'R1' || r.region === 'R2')
    : reports;

  const base = source.map((emp) => ({
    code: emp.code,
    region: emp.region,
    ...employeeScorecard(emp),
  }));

  const byCashShare = [...base].sort(
    (a, b) => b.cashShare - a.cashShare || b.cash - a.cash || a.code.localeCompare(b.code, 'pl'),
  );
  const byCashAbs = [...base].sort(
    (a, b) => b.cash - a.cash || b.cashShare - a.cashShare || a.code.localeCompare(b.code, 'pl'),
  );
  /** Wyższy udział wierzycielowi (0 zł rejonowych) / ustaleń = „ciężar poza koszykiem” — ranking malejący po udziale. */
  const byCreditor = [...base].sort(
    (a, b) =>
      b.wplatyWierzycielowiShare - a.wplatyWierzycielowiShare ||
      b.wplatyWierzycielowi - a.wplatyWierzycielowi ||
      a.code.localeCompare(b.code, 'pl'),
  );
  const byAsset = [...base].sort(
    (a, b) =>
      b.ustaleniaShare - a.ustaleniaShare ||
      b.ustaleniaMajatku - a.ustaleniaMajatku ||
      a.code.localeCompare(b.code, 'pl'),
  );

  const rankMap = (sorted: typeof base): Map<string, number> => {
    const map = new Map<string, number>();
    sorted.forEach((row, i) => map.set(row.code, i + 1));
    return map;
  };

  const rShare = rankMap(byCashShare);
  const rAbs = rankMap(byCashAbs);
  const rCred = rankMap(byCreditor);
  const rAsset = rankMap(byAsset);

  return base
    .map((row) => ({
      ...row,
      rankCashShare: rShare.get(row.code) ?? 0,
      rankCashAbs: rAbs.get(row.code) ?? 0,
      rankCreditorShare: rCred.get(row.code) ?? 0,
      rankAssetShare: rAsset.get(row.code) ?? 0,
    }))
    .sort((a, b) => b.cashShare - a.cashShare || a.code.localeCompare(b.code, 'pl'));
};

export const sortPersonalQuality = (
  rows: PersonalQualityRow[],
  key: PersonalQualitySortKey,
  dir: 'asc' | 'desc' = 'desc',
): PersonalQualityRow[] => {
  const sign = dir === 'desc' ? -1 : 1;
  return [...rows].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    if (typeof av === 'string' && typeof bv === 'string') {
      return sign * av.localeCompare(bv, 'pl');
    }
    return sign * ((av as number) - (bv as number)) || a.code.localeCompare(b.code, 'pl');
  });
};
