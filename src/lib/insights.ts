import { regionCashSummaries } from '@/data/employees';
import { REGION_LABELS, REGION_SHORT } from '@/data/seed';
import { formatCurrency, formatInteger, formatPercent, formatSignedPercent } from '@/lib/format';
import type { Analysis } from '@/lib/analysis';
import type { AggregateMetrics, MonthMetrics, RegionId } from '@/types';

export type InsightTone = 'good' | 'warn' | 'bad' | 'neutral';
export type InsightKind = 'verdict' | 'action' | 'watch';

export interface InsightItem {
  id: string;
  kind: InsightKind;
  tone: InsightTone;
  title: string;
  body: string;
  region?: RegionId | 'ALL';
  priority: number;
}

export interface RegionQuality {
  region: RegionId;
  commissionShare: number;
  noCommissionShare: number;
  refundRate: number;
  /** Prowizyjne / RAZEM WSZYSTKO — realny zarobek w obsłużonym obrocie. */
  earningsQuality: number;
  /** (Bezprowizyjne + zwroty) / RAZEM WSZYSTKO. */
  leakage: number;
  worstRefundMonth: MonthMetrics | null;
  bestCommissionMonth: MonthMetrics | null;
  aggregate: AggregateMetrics;
}

export interface InsightReport {
  headline: string;
  summary: string;
  qualities: RegionQuality[];
  verdicts: InsightItem[];
  actions: InsightItem[];
  watches: InsightItem[];
}

const share = (part: number, whole: number): number => (whole === 0 ? 0 : (part / whole) * 100);

const regionRows = (rows: MonthMetrics[], region: RegionId): MonthMetrics[] =>
  rows.filter((row) => row.region === region);

const pickWorstRefund = (rows: MonthMetrics[]): MonthMetrics | null => {
  if (rows.length === 0) return null;
  return [...rows].sort((a, b) => b.refundRate - a.refundRate || b.refunds - a.refunds)[0] ?? null;
};

const pickBestCommission = (rows: MonthMetrics[]): MonthMetrics | null => {
  if (rows.length === 0) return null;
  return [...rows].sort((a, b) => b.commission - a.commission)[0] ?? null;
};

const buildQuality = (region: RegionId, agg: AggregateMetrics, rows: MonthMetrics[]): RegionQuality => {
  const grand = agg.grandTotal;
  return {
    region,
    commissionShare: share(agg.commission, agg.total),
    noCommissionShare: agg.noCommissionShare,
    refundRate: agg.refundRate,
    earningsQuality: share(agg.commission, grand),
    leakage: share(agg.noCommission + agg.refunds, grand),
    worstRefundMonth: pickWorstRefund(rows),
    bestCommissionMonth: pickBestCommission(rows),
    aggregate: agg,
  };
};

const compareRegions = (a: RegionQuality, b: RegionQuality): InsightItem[] => {
  const items: InsightItem[] = [];
  const betterEarnings = a.earningsQuality >= b.earningsQuality ? a : b;
  const worseEarnings = betterEarnings.region === a.region ? b : a;
  const gap = betterEarnings.earningsQuality - worseEarnings.earningsQuality;

  items.push({
    id: 'verdict-quality',
    kind: 'verdict',
    tone: gap >= 3 ? 'good' : 'neutral',
    title: `${REGION_LABELS[betterEarnings.region]} ma lepszą jakość egzekucji`,
    body: `Udział kwot prowizyjnych w całym obrocie obsłużonym: ${REGION_SHORT[betterEarnings.region]} ${formatPercent(betterEarnings.earningsQuality, 1)} wobec ${REGION_SHORT[worseEarnings.region]} ${formatPercent(worseEarnings.earningsQuality, 1)}. Im więcej prowizyjnych, tym więcej realnego zarobku — to główna miara, na której warto się oprzeć.`,
    region: betterEarnings.region,
    priority: 10,
  });

  const worseRefunds = a.refundRate >= b.refundRate ? a : b;
  const betterRefunds = worseRefunds.region === a.region ? b : a;
  if (worseRefunds.refundRate - betterRefunds.refundRate >= 1) {
    items.push({
      id: 'verdict-refunds',
      kind: 'verdict',
      tone: worseRefunds.refundRate >= 12 ? 'bad' : 'warn',
      title: `${REGION_LABELS[worseRefunds.region]} ciągnie w dół zwrotami`,
      body: `Stopa zwrotów ${REGION_SHORT[worseRefunds.region]} to ${formatPercent(worseRefunds.refundRate)} (przy ${formatPercent(betterRefunds.refundRate)} w ${REGION_SHORT[betterRefunds.region]}). Zwroty są najmniej pożądane: obniżają wynik i obciążają obsługę bez zarobku.`,
      region: worseRefunds.region,
      priority: 20,
    });
  }

  const worseNoComm = a.noCommissionShare >= b.noCommissionShare ? a : b;
  const betterNoComm = worseNoComm.region === a.region ? b : a;
  if (worseNoComm.noCommissionShare - betterNoComm.noCommissionShare >= 0.5) {
    items.push({
      id: 'verdict-nocomm',
      kind: 'verdict',
      tone: 'warn',
      title: `${REGION_LABELS[worseNoComm.region]} ma więcej bezprowizyjnych`,
      body: `Bezprowizyjne to ruch bez zarobku: ${formatPercent(worseNoComm.noCommissionShare, 2)} udziału w ${REGION_SHORT[worseNoComm.region]} wobec ${formatPercent(betterNoComm.noCommissionShare, 2)} w ${REGION_SHORT[betterNoComm.region]}. Dużo wpłat bezprowizyjnych nie buduje wyniku.`,
      region: worseNoComm.region,
      priority: 30,
    });
  }

  return items;
};

const cashImpactVerdict = (a: RegionQuality, b: RegionQuality): InsightItem | null => {
  const cashA = regionCashSummaries().find((s) => s.key === a.region);
  const cashB = regionCashSummaries().find((s) => s.key === b.region);
  if (!cashA || !cashB || cashA.key === 'OUT' || cashB.key === 'OUT') return null;

  const higherCash = cashA.cashShare >= cashB.cashShare ? cashA : cashB;
  const lowerCash = higherCash.key === cashA.key ? cashB : cashA;
  if (higherCash.key === 'OUT' || lowerCash.key === 'OUT') return null;

  const higherCashRegion: RegionId = higherCash.key;
  const lowerCashRegion: RegionId = lowerCash.key;
  const higherFin = a.aggregate.commission >= b.aggregate.commission ? a : b;
  const aligned = higherCashRegion === higherFin.region;

  return {
    id: 'verdict-cash-basket',
    kind: 'verdict',
    tone: aligned ? 'good' : 'warn',
    title: aligned
      ? `${REGION_LABELS[higherCashRegion]} łączy wyższy udział kasowy z wyższymi prowizyjnymi`
      : `Koszyk kasowy i prowizyjne rozchodzą się między rejonami`,
    body: aligned
      ? `Udział czynności kasowych: ${REGION_SHORT[higherCashRegion]} ${formatPercent(higherCash.cashShare, 1)} vs ${REGION_SHORT[lowerCashRegion]} ${formatPercent(lowerCash.cashShare, 1)}. Kierunek zgodny z prowizyjnymi (${formatCurrency(higherFin.aggregate.commission, 0)} w ${REGION_SHORT[higherFin.region]}) — bez przypisywania zł do pojedynczej czynności. Wpłaty wierzycielowi po/przed poza koszykiem (0 zł rejonowych).`
      : `Więcej czynności kasowych (udział) ma ${REGION_SHORT[higherCashRegion]} (${formatPercent(higherCash.cashShare, 1)}), a wyższe prowizyjne ${REGION_SHORT[higherFin.region]} (${formatCurrency(higherFin.aggregate.commission, 0)}). Liczby czynności i serie zł mierzą co innego — nie mylić udziału kasowego z wynikiem. Wpłaty wierzycielowi = sztuka poza sys., nie kwoty rejonu.`,
    region: higherCashRegion,
    priority: 25,
  };
};

const buildRegionItems = (q: RegionQuality, peer: RegionQuality | null): InsightItem[] => {
  const items: InsightItem[] = [];
  const label = REGION_LABELS[q.region];
  const short = REGION_SHORT[q.region];
  const onePp = q.aggregate.total / 100;

  if (q.worstRefundMonth && q.worstRefundMonth.refundRate >= 15) {
    const m = q.worstRefundMonth;
    items.push({
      id: `action-refund-${q.region}`,
      kind: 'action',
      tone: 'bad',
      priority: 1,
      region: q.region,
      title: `${short}: rozpracuj zwroty z miesiąca ${m.monthLabel.toLowerCase()}`,
      body: `Stopa ${formatPercent(m.refundRate)} i ${formatCurrency(m.refunds, 0)} zwrotów przy ${formatCurrency(m.total, 0)} wpłat. To największy „dziurawy” miesiąc rejonu — sprawdź przyczyny i nie dopuszczaj powtórki. Alert: reaguj już od ${formatPercent(Math.max(10, q.refundRate * 0.7), 0)}.`,
    });
  } else if (q.refundRate >= 10) {
    items.push({
      id: `action-refund-avg-${q.region}`,
      kind: 'action',
      tone: 'warn',
      priority: 2,
      region: q.region,
      title: `${short}: zejdź ze stopą zwrotów poniżej 10 %`,
      body: `Dziś średnio ${formatPercent(q.refundRate)}. Jeden punkt procentowy mniej to ok. ${formatCurrency(onePp, 0)} mniej zwrotów przy obecnym poziomie wpłat. Zwroty nie budują prowizji — to pierwszy dźwignia poprawy wyniku.`,
    });
  }

  if (q.earningsQuality < 85) {
    items.push({
      id: `action-quality-${q.region}`,
      kind: 'action',
      tone: q.earningsQuality < 75 ? 'bad' : 'warn',
      priority: 2,
      region: q.region,
      title: `${short}: podnieś jakość egzekucji powyżej 85 %`,
      body: `Dziś ${formatPercent(q.earningsQuality, 1)} prowizyjnych w obrocie obsłużonym. Reszta (${formatPercent(q.leakage, 1)}) to bezprowizyjne i zwroty — ruch, który nie płaci. Cel: więcej spraw kończących się kwotą prowizyjną.`,
    });
  }

  if (q.noCommissionShare >= 2) {
    items.push({
      id: `action-nocomm-${q.region}`,
      kind: 'action',
      tone: 'warn',
      priority: 3,
      region: q.region,
      title: `${short}: ogranicz bezprowizyjne`,
      body: `Udział ${formatPercent(q.noCommissionShare, 2)} oznacza pracę bez zarobku. Przenieś możliwe wpłaty na ścieżkę prowizyjną albo odfiltruj sprawy, które tylko „robią ZDP” bez wyniku.`,
    });
  }

  if (peer && q.earningsQuality + 2 < peer.earningsQuality) {
    items.push({
      id: `action-catchup-${q.region}`,
      kind: 'action',
      tone: 'warn',
      priority: 2,
      region: q.region,
      title: `${label}: dogoń ${REGION_SHORT[peer.region]} w prowizyjnych`,
      body: `Różnica jakości egzekucji: ${formatSignedPercent(q.earningsQuality - peer.earningsQuality)}. Nie chodzi o więcej przelewów za wszelką cenę — chodzi o wyższy udział kwot prowizyjnych i niższe zwroty.`,
    });
  }

  if (q.bestCommissionMonth) {
    const m = q.bestCommissionMonth;
    items.push({
      id: `watch-best-${q.region}`,
      kind: 'watch',
      tone: 'good',
      priority: 50,
      region: q.region,
      title: `${short}: wzorzec z ${m.monthLabel.toLowerCase()}`,
      body: `Najwięcej prowizyjnych: ${formatCurrency(m.commission, 0)} przy ${formatInteger(m.transfers)} przelewach (śr. ${formatCurrency(m.avgTransfer, 0)}). Warto powtórzyć ten profil spraw, zamiast gonić samą liczbę ZDP.`,
    });
  }

  return items;
};

const uniqueById = (items: InsightItem[]): InsightItem[] => {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
};

export const buildInsightReport = (analysis: Analysis): InsightReport => {
  const r1Rows = regionRows(analysis.rows, 'R1');
  const r2Rows = regionRows(analysis.rows, 'R2');
  const q1 = buildQuality('R1', analysis.byRegion.R1, r1Rows);
  const q2 = buildQuality('R2', analysis.byRegion.R2, r2Rows);

  const hasBoth = analysis.regions.includes('R1') && analysis.regions.includes('R2');
  const qualities = analysis.regions.map((region) => (region === 'R1' ? q1 : q2));

  const regionItems = [
    ...(analysis.regions.includes('R1') ? buildRegionItems(q1, hasBoth ? q2 : null) : []),
    ...(analysis.regions.includes('R2') ? buildRegionItems(q2, hasBoth ? q1 : null) : []),
  ];

  const verdicts: InsightItem[] = [];

  if (analysis.totals.grandTotal > 0) {
    const periodQuality = share(analysis.totals.commission, analysis.totals.grandTotal);
    const periodLeak = share(analysis.totals.noCommission + analysis.totals.refunds, analysis.totals.grandTotal);
    verdicts.push({
      id: 'verdict-period',
      kind: 'verdict',
      tone: periodQuality >= 85 ? 'good' : periodQuality >= 75 ? 'warn' : 'bad',
      title: `W okresie ${formatPercent(periodQuality, 1)} obrotu to realny zarobek`,
      body: `Z ${formatCurrency(analysis.totals.grandTotal, 0)} obsłużonego obrotu (wpłaty + zwroty) prowizyjne dają ${formatCurrency(analysis.totals.commission, 0)}. Pozostałe ${formatPercent(periodLeak, 1)} (${formatCurrency(analysis.totals.noCommission + analysis.totals.refunds, 0)}) to bezprowizyjne i zwroty — nie budują wyniku.`,
      region: 'ALL',
      priority: 5,
    });
  }

  if (hasBoth) {
    verdicts.push(...compareRegions(q1, q2));
    const cashVerdict = cashImpactVerdict(q1, q2);
    if (cashVerdict) verdicts.push(cashVerdict);
  }

  const actions = uniqueById(regionItems.filter((item) => item.kind === 'action')).sort(
    (a, b) => a.priority - b.priority || a.title.localeCompare(b.title, 'pl'),
  );
  const watches = uniqueById(regionItems.filter((item) => item.kind === 'watch')).sort(
    (a, b) => a.priority - b.priority,
  );

  const leader = hasBoth ? (q1.earningsQuality >= q2.earningsQuality ? q1 : q2) : qualities[0];
  const laggard = hasBoth ? (leader?.region === 'R1' ? q2 : q1) : null;

  const headline = leader
    ? hasBoth && laggard
      ? `${REGION_LABELS[leader.region]} wygrywa jakością egzekucji — ${REGION_LABELS[laggard.region]} wymaga korekty`
      : `Jakość egzekucji: ${formatPercent(leader.earningsQuality, 1)} prowizyjnych w obrocie`
    : 'Brak danych do wniosków';

  const summary = leader
    ? [
        'Reguła odczytu: prowizyjne = zarobek, bezprowizyjne = ruch bez zarobku, zwroty = najgorszy koszt.',
        `Jakość egzekucji (prowizyjne / obrót obsłużony): ${qualities
          .map((q) => `${REGION_SHORT[q.region]} ${formatPercent(q.earningsQuality, 1)}`)
          .join(', ')}.`,
        laggard
          ? `Najpierw zbij zwroty i bezprowizyjne w ${REGION_SHORT[laggard.region]}, potem skaluj prowizyjne.`
          : 'Utrzymuj wysoki udział prowizyjnych i niską stopę zwrotów.',
      ].join(' ')
    : 'Wybierz zakres z danymi, żeby zobaczyć wnioski.';

  return {
    headline,
    summary,
    qualities,
    verdicts: verdicts.sort((a, b) => a.priority - b.priority),
    actions: actions.slice(0, 6),
    watches: watches.slice(0, 4),
  };
};
