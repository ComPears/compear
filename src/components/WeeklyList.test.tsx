import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { fetchProduct, Product } from '../api/client';
import { useBasketStore } from '../store/basketStore';
import { WeeklyList, readWeekly } from './WeeklyList';

vi.mock('../api/client', () => ({ fetchProduct: vi.fn() }));
vi.mock('../context/CountryContext', () => ({ useCountry: () => ({ country: { code: 'uk' } }) }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ t: (key: string) => key }) }));

const key = 'compear-weekly-list-uk';
const current = { id: 'sku', effectivePrice: 1.45 } as Product;
afterEach(() => {
  cleanup();
  useBasketStore.getState().clear();
  localStorage.removeItem(key);
  vi.resetAllMocks();
});

it('saves only country-specific IDs and quantities, then reloads current prices', async () => {
  useBasketStore.getState().add({ ...current, effectivePrice: 1.25 }, 2);
  const view = render(<WeeklyList />);
  fireEvent.click(screen.getByText('shop.save'));
  expect(readWeekly(key)).toEqual([{ id: 'sku', quantity: 2 }]);
  expect(readWeekly('compear-weekly-list-de')).toEqual([]);
  view.unmount();
  useBasketStore.getState().clear();
  vi.mocked(fetchProduct).mockResolvedValue(current);
  render(<WeeklyList />);
  fireEvent.click(screen.getByText('shop.restore (1)'));
  await waitFor(() => expect(useBasketStore.getState().items).toEqual([{ product: current, quantity: 2 }]));
  expect(fetchProduct).toHaveBeenCalledWith('sku', 'uk');
});

it('does not silently drop missing items or restore stale quotes', async () => {
  localStorage.setItem(key, JSON.stringify([{ id: 'sku', quantity: 1 }, { id: 'out', quantity: 2 }]));
  vi.mocked(fetchProduct).mockResolvedValueOnce(current).mockRejectedValueOnce(Error('missing'));
  render(<WeeklyList />);
  fireEvent.click(screen.getByText('shop.restore (2)'));
  expect(await screen.findByText('shop.missing')).toBeInTheDocument();
  expect(readWeekly(key)).toHaveLength(2);
  expect(useBasketStore.getState().items).toEqual([]);
});
