export const sum = (values: number[]): number => values.reduce((acc, value) => acc + value, 0);

export const mean = (values: number[]): number => (values.length === 0 ? 0 : sum(values) / values.length);

export const median = (values: number[]): number => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
};

/** Odchylenie standardowe próbkowe (n−1). */
export const stdDev = (values: number[]): number => {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const variance = sum(values.map((value) => (value - avg) ** 2)) / (values.length - 1);
  return Math.sqrt(variance);
};

export const coefficientOfVariation = (values: number[]): number => {
  const avg = mean(values);
  return avg === 0 ? 0 : (stdDev(values) / avg) * 100;
};

export const quantile = (values: number[], q: number): number => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sorted[base + 1];
  return next === undefined ? sorted[base] : sorted[base] + rest * (next - sorted[base]);
};

export interface IqrBounds {
  q1: number;
  q3: number;
  iqr: number;
  lower: number;
  upper: number;
}

export const iqrBounds = (values: number[]): IqrBounds => {
  const q1 = quantile(values, 0.25);
  const q3 = quantile(values, 0.75);
  const iqr = q3 - q1;
  return { q1, q3, iqr, lower: q1 - 1.5 * iqr, upper: q3 + 1.5 * iqr };
};

export const pearson = (xs: number[], ys: number[]): number => {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const mx = mean(xs.slice(0, n));
  const my = mean(ys.slice(0, n));
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i += 1) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : num / denom;
};

export interface LinearFit {
  slope: number;
  intercept: number;
  r2: number;
}

export const linearRegression = (xs: number[], ys: number[]): LinearFit => {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return { slope: 0, intercept: ys[0] ?? 0, r2: 0 };
  const mx = mean(xs.slice(0, n));
  const my = mean(ys.slice(0, n));
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = my - slope * mx;
  const r = pearson(xs, ys);
  return { slope, intercept, r2: r * r };
};

export const zScore = (value: number, values: number[]): number => {
  const sd = stdDev(values);
  return sd === 0 ? 0 : (value - mean(values)) / sd;
};

export const safeDivide = (numerator: number, denominator: number): number =>
  denominator === 0 ? 0 : numerator / denominator;

/** Porównanie kwot z tolerancją groszową — dane źródłowe są podawane z dokładnością do 0,01 zł. */
export const equalWithinCent = (a: number, b: number): boolean => Math.abs(a - b) < 0.005;
