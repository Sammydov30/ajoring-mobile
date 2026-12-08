// Shared formatting. Implemented without Intl so it behaves the same on every
// device/Hermes build (currency and date formatting via Intl can vary on RN).

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Format an amount as Nigerian Naira, e.g. ₦3,799.50. */
export function naira(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  const [whole, frac] = Math.abs(amount).toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}₦${grouped}.${frac}`;
}

/** A short date, e.g. 23 Apr 2025. */
export function shortDate(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Date with time, e.g. 23 Apr 2025, 14:05. */
export function dateTime(iso: string): string {
  const d = new Date(iso);
  return `${shortDate(iso)}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Group a 10-digit NUBAN for readability, e.g. 012 345 6789. */
export function accountNo(value: string): string {
  return value.length === 10 ? `${value.slice(0, 3)} ${value.slice(3, 6)} ${value.slice(6)}` : value;
}
