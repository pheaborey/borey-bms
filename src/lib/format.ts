import { CURRENCIES } from "./config";

export function formatMoney(value: number, currency: string) {
  const spec = CURRENCIES[currency] || CURRENCIES.USD;
  const n = Number(value || 0);
  const text = spec.decimals === 0 ? Math.round(n).toLocaleString("en-US") : n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return spec.position === "prefix" ? `${spec.symbol}${text}` : `${text} ${spec.symbol}`;
}

export function fmtQty(value: number) {
  const n = Number(value || 0);
  return Math.abs(n - Math.round(n)) < 0.001 ? String(Math.round(n)) : n.toFixed(2);
}

export function todayStr() {
  const d = new Date();
  // Use local date in ISO format (server time; acceptable for MVP)
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 10);
}

export function nowStr() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 19).replace("T", " ");
}
