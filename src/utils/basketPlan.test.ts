import { describe, expect, it } from 'vitest';
import type { Product } from '../api/client';
import { basketPlan, lineCost, samePack } from './basketPlan';
import { scoreRelevance } from './productGrouping';

const offer = (name: string, store: string, price: number, patch: Partial<Product> = {}): Product => ({
  id: name + store, store, productName: name, canonicalName: name, brand: null, identityKey: 'tok:' + name + '|1l',
  packageSize: '1 l', weightInGrams: null, originalPrice: price, effectivePrice: price,
  unitPrice: price, effectiveUnitPrice: price, promoType: null, promoValue: null, promoValidUntil: null, ...patch,
});
const milk = offer('milk', 'A', 1), juice = offer('juice', 'B', 2);
const items = [{product: milk, quantity: 2}, {product: juice, quantity: 1}];
const prices = {milkA: [milk, offer('milk', 'B', 2)], juiceB: [juice, offer('juice', 'A', 3)]};

describe('basket comparison', () => {
  it('only compares complete baskets, respecting stores and quantities', () => {
    expect(basketPlan(items, prices, [])).toMatchObject({total: 400, single: {store: 'A', total: 500}, savings: 100});
    expect(basketPlan(items, prices, ['B'])).toMatchObject({total: 600, savings: 0});
    expect(basketPlan(items, {milkA:[milk], juiceB:[juice]}, [])?.single).toBeUndefined();
    expect(basketPlan(items, {milkA:[milk]}, [])).toBeNull();
    expect(basketPlan(items, prices, ['C'])).toBeNull();
  });
  it('excludes expired prices, pack changes and conflicting barcodes', () => {
    expect(basketPlan(items, {...prices, milkA:[{...milk, promoValidUntil:'2001-01-01'}]}, [])).toBeNull();
    expect(samePack(milk, offer('milk', 'B', 1, { packageSize: '2 l' }))).toBe(false);
    expect(samePack({...milk, barcode:'123'}, {...milk, barcode:'456'})).toBe(false);
  });
  it('applies discounts only to eligible quantities, without membership assumptions', () => {
    const promo = {...milk, promoType:'MULTI_BUY', promoQuantity:3, effectivePrice:2/3};
    expect(lineCost(promo, 4)).toBe(300);
    expect(lineCost({...promo, priceType:'loyalty'}, 3)).toBe(300);
    expect(lineCost({...milk, promoType:'BOGO', effectivePrice:0.5}, 3)).toBe(200);
  });
  it('ranks drinking milk before seasonal sweets, preserving specific intent', () => {
    const sweets = offer('Milk Reindeers', 'B', 0.4, { packageSize:'50 g' });
    const drink = offer('Scottish Semi Skimmed Milk', 'A', 1);
    expect(scoreRelevance(drink,'milk')).toBeGreaterThan(scoreRelevance(sweets,'milk'));
    expect(scoreRelevance(sweets,'milk reindeers')).toBeGreaterThan(scoreRelevance(drink,'milk reindeers'));
  });
});
