export const WEBSITE_ORDER_MARKER = "Website order — pay on delivery or at pickup";

export const WEBSITE_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "ready",
  "completed",
  "cancelled",
] as const;

export type WebsiteOrderStatus = (typeof WEBSITE_ORDER_STATUSES)[number];

export function isWebsiteOrder(notes: string | null) {
  return notes?.startsWith(WEBSITE_ORDER_MARKER) ?? false;
}

export function isWebsiteOrderStatus(value: string): value is WebsiteOrderStatus {
  return WEBSITE_ORDER_STATUSES.some(status => status === value);
}
