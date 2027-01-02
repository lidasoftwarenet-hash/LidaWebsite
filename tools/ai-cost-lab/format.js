const SMALL_AMOUNT = 1;
const PRECISE_LIMIT = 0.1;
const CENTS_LIMIT = 1_000;
const COMPACT_AXIS_LIMIT = 10_000;
const COMPACT_LIMIT = 1_000_000;
const LOCALE = 'en-US';

export function formatMoney(amount) {
  const sign = amount < 0 ? '-' : '';
  const size = Math.abs(amount);
  const isWhole = Math.abs(size - Math.round(size)) < 0.005;
  if (size > 0 && size < 0.0001) return `${sign}under $0.0001`;
  if (size > 0 && size < SMALL_AMOUNT) return `${sign}$${size.toLocaleString(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  const digits = isWhole ? 0 : 2;
  return `${sign}$${size.toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function formatEstimate(amount) {
  const size = Math.abs(amount);
  if (size < PRECISE_LIMIT && size >= 0.0001) return `${amount < 0 ? '-' : ''}$${size.toLocaleString(LOCALE, { maximumSignificantDigits: 2 })}`;
  if (size >= COMPACT_LIMIT) return formatCompact(amount);
  if (size < 0.0001) return formatMoney(amount);
  const digits = size >= CENTS_LIMIT ? 0 : 2;
  return `${amount < 0 ? '-' : ''}$${size.toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

const formatCompact = (amount) => amount.toLocaleString(LOCALE, { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 2 });

export const formatAxis = (amount) => (amount >= COMPACT_AXIS_LIMIT ? formatCompact(amount) : formatMoney(amount));

export function formatTotal(amount, isLowerBound) {
  if (!isLowerBound) return formatMoney(amount);
  return amount > 0 ? `${formatMoney(amount)}+` : 'Unknown';
}

export const formatPrice = (amount) => (amount === 0 ? 'Free' : formatMoney(amount));

const FIELD_DECIMALS = 6;

export const formatFieldValue = (value) => value.toLocaleString(LOCALE, { maximumFractionDigits: FIELD_DECIMALS });

export const formatNumber = (value) => value.toLocaleString(LOCALE);

export function formatDate(isoDate) {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatList(items) {
  return new Intl.ListFormat('en', { type: 'conjunction' }).format(items);
}
