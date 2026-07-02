const nf1 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

export function fmtT(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return '–';
  return nf1.format(v);
}

export function fmtInt(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return '–';
  return nf0.format(v);
}

export function fmtPct(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return '–';
  const sign = v > 0 ? '+' : '';
  return `${sign}${nf1.format(v)}%`;
}

export function fmtDelta(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return '–';
  const sign = v > 0 ? '+' : '';
  return `${sign}${nf1.format(v)} t`;
}

export const MONTH_NAMES_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
