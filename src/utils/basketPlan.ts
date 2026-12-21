import type { Product } from '../api/client';
import type { BasketItem } from '../store/basketStore';

// Work in minor units. Round complete bundles, never the displayed unit average.
export function lineCost(product: Product, quantity: number) {
  const full = Math.round(product.originalPrice * 100);
  if (product.priceType === 'loyalty' || (product.promoValidUntil && Date.parse(product.promoValidUntil) <= Date.now())) {
    return full * quantity;
  }
  const pair = ['SECOND_FREE', 'BOGO', 'SECOND_HALF'].includes(product.promoType ?? '');
  const size = pair ? 2 : product.promoQuantity || 1;
  if (!Number.isSafeInteger(size) || size < 1) return full * quantity;
  const bundle = Math.round(product.effectivePrice * size * 100);
  return Math.floor(quantity / size) * bundle + (quantity % size) * full;
}

export function samePack(item: Product, offer: Product) {
  if (item.currency && offer.currency && item.currency !== offer.currency) return false;
  if (item.barcode && offer.barcode && item.barcode !== offer.barcode) return false;
  if (item.id === offer.id) return true;
  if (!item.packageSize || item.packageSize !== offer.packageSize) return false;
  if (item.barcode && item.barcode === offer.barcode) return true;
  return Boolean(item.identityKey && item.identityKey === offer.identityKey &&
    !item.identityKey.endsWith('|na') && item.brand === offer.brand &&
    item.canonicalName && item.canonicalName === offer.canonicalName);
}

export type PriceBook = Record<string, Product[]>;
export function basketPlan(items: BasketItem[], prices: PriceBook, preferred: string[]) {
  const options = items.map(({ product, quantity }) => (prices[product.id] ?? [])
    .filter(p => samePack(product, p) && (!preferred.length || preferred.includes(p.store)) &&
      (!p.promoValidUntil || Date.parse(p.promoValidUntil) > Date.now()))
    .map(p => ({ product: p, quantity, cost: lineCost(p, quantity) }))
    .filter(line => Number.isSafeInteger(line.cost) && line.cost > 0)
    .sort((a, b) => a.cost - b.cost));
  if (!items.length || options.some(offers => !offers.length)) return null;

  const split = options.map(offers => offers[0]);
  const total = split.reduce((sum, line) => sum + line.cost, 0);
  const stores = [...new Set(options[0].map(line => line.product.store))];
  const single = stores.flatMap(store => {
    const lines = options.map(offers => offers.find(line => line.product.store === store));
    if (lines.some(line => !line)) return [];
    return [{ store, total: lines.reduce((sum, line) => sum + line!.cost, 0) }];
  }).sort((a, b) => a.total - b.total)[0];
  return { split, total, single, savings: single ? single.total - total : 0 };
}

// Limit concurrent requests for large lists and stop scheduling if the view changes.
export async function collect<T, R>(rows: T[], read: (row: T) => Promise<R>, signal: AbortSignal) {
  const results: R[] = [];
  let cursor = 0;
  async function worker() {
    while (cursor < rows.length && !signal.aborted) {
      const index = cursor++;
      results[index] = await read(rows[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, rows.length) }, worker));
  return results;
}
