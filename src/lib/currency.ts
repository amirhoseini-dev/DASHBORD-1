export const currencies = {
  USD: { name: "US Dollar", country: "United States", countryCode: "US", symbol: "$", perUsd: 1 },
  EUR: { name: "Euro", country: "European Union", countryCode: "EU", symbol: "€", perUsd: 0.92 },
  GBP: { name: "British Pound", country: "United Kingdom", countryCode: "GB", symbol: "£", perUsd: 0.79 },
  CAD: { name: "Canadian Dollar", country: "Canada", countryCode: "CA", symbol: "CA$", perUsd: 1.36 },
  INR: { name: "Indian Rupee", country: "India", countryCode: "IN", symbol: "₹", perUsd: 83.2 },
  SGD: { name: "Singapore Dollar", country: "Singapore", countryCode: "SG", symbol: "S$", perUsd: 1.34 },
} as const;

export type CurrencyCode = keyof typeof currencies;
export const currencyCodes = Object.keys(currencies) as CurrencyCode[];

export const countries = [
  { name: "United States", code: "US", currency: "USD" },
  { name: "United Kingdom", code: "GB", currency: "GBP" },
  { name: "France", code: "FR", currency: "EUR" },
  { name: "Germany", code: "DE", currency: "EUR" },
  { name: "Italy", code: "IT", currency: "EUR" },
  { name: "Canada", code: "CA", currency: "CAD" },
  { name: "India", code: "IN", currency: "INR" },
  { name: "Singapore", code: "SG", currency: "SGD" },
] as const;

export function isCurrency(value: string): value is CurrencyCode {
  return Object.prototype.hasOwnProperty.call(currencies, value);
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getRate(from: CurrencyCode, to: CurrencyCode): number {
  return currencies[to].perUsd / currencies[from].perUsd;
}

export function getQuote(amount: number, from: CurrencyCode, to: CurrencyCode) {
  const rate = getRate(from, to);
  const fee = roundMoney(Math.max(2, amount * 0.005));
  return { rate, fee, total: roundMoney(amount + fee), receiveAmount: roundMoney(amount * rate) };
}

export function formatMoney(amount: number | string, currency: string = "USD"): string {
  const code = isCurrency(currency) ? currency : "USD";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: code, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(amount));
}
