import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@mui/material';
import { AxiosError } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from './api/client';
import { GuideShelf } from './components/GuideShelf';
import { CountryCode, CountryProvider } from './context/CountryContext';
import { LanguageProvider } from './context/LanguageContext';
import { GuidePage } from './pages/GuidePage';
import theme from './theme';

const milk = { slug: 'milk', title: 'Milk', section: 'breakfast', offerCount: 6, storeCount: 2, lowPackPrice: 1.25 };

function guides(country: CountryCode = 'uk', slug = '') {
  return <MemoryRouter initialEntries={[`/${country}/guides/${slug}`]}>
    <ThemeProvider theme={theme}>
      <CountryProvider initialCountryCode={country}>
        <LanguageProvider>
          <Routes>
            <Route path="/:country/guides" element={<GuideShelf />} />
            <Route path="/:country/guides/:guideSlug" element={<GuidePage />} />
          </Routes>
        </LanguageProvider>
      </CountryProvider>
    </ThemeProvider>
  </MemoryRouter>;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('shopping guide availability', () => {
  it('keeps every section usable on failure and fills the cards after retry', async () => {
    const get = vi.spyOn(api, 'get').mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ data: [milk] });
    render(guides());
    expect(screen.getByRole('link', { name: /Milk/ })).toHaveAttribute('href', '/uk/guides/milk');
    const retry = await screen.findByRole('button', { name: 'Try again' });
    expect(screen.queryByText(/No fresh offers/)).toBeNull();
    expect(screen.queryByText(/sampled offers|£/)).toBeNull();
    for (const [section, title] of [['The cupboard edit', 'Rice'], ['Around the home', 'Shampoo'], ['Family care', 'Baby wipes'], ['The breakfast shelf', 'Coffee']]) {
      fireEvent.click(screen.getByRole('tab', { name: section }));
      expect(screen.getByRole('heading', { name: title })).toBeVisible();
    }
    fireEvent.click(retry);
    expect(await screen.findByText('6 sampled offers')).toBeVisible();
    expect(screen.getByText(/£1.25/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('retries a timeout once without a page reload', async () => {
    vi.useFakeTimers();
    const get = vi.spyOn(api, 'get').mockRejectedValueOnce(new AxiosError('timeout', 'ECONNABORTED')).mockResolvedValueOnce({ data: [milk] });
    render(guides());
    await act(async () => { await vi.advanceTimersByTimeAsync(1600); });
    expect(get).toHaveBeenCalledTimes(2);
    expect(screen.getByText('6 sampled offers')).toBeVisible();
  });

  it('preserves topic links for a successful but empty response', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] });
    render(guides('nl'));
    expect(await screen.findByRole('link', { name: /Havermout Bekijk de gids/ })).toHaveAttribute('href', '/nl/guides/oats');
    expect(screen.queryByText(/€|bekeken aanbiedingen|Opnieuw proberen/)).toBeNull();
  });

  it('stops automatic retries after the second server failure', async () => {
    vi.useFakeTimers();
    const get = vi.spyOn(api, 'get').mockRejectedValue({ isAxiosError: true, response: { status: 503 } });
    render(guides());
    await act(async () => { await vi.advanceTimersByTimeAsync(10000); });
    expect(get).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Oats/ })).toBeVisible();
  });

  it('does not retry a rate limit on a timer or lose the guide tips', async () => {
    vi.useFakeTimers();
    const get = vi.spyOn(api, 'get').mockRejectedValue({ isAxiosError: true, response: { status: 429 } });
    render(guides('uk', 'olive-oil'));
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(get).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Olive oil' })).toBeVisible();
    expect(screen.getByText(/Separate extra virgin oil/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Search for Olive oil' })).toHaveAttribute('href', '/uk/search?q=Olive%20oil');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible();
    expect(screen.queryByText(/No fresh offers/)).toBeNull();
  });

  it('distinguishes confirmed empty guides from an error and links to a local search', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { slug: 'baby-wipes', title: 'Feuchttücher', products: [] } });
    render(guides('de', 'baby-wipes'));
    expect(await screen.findByText(/Noch keine aktuellen Angebote/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Produktsuche: Feuchttücher' })).toHaveAttribute('href', '/de/search?q=Feuchtt%C3%BCcher');
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).toBeNull();
  });

  it('clears UK prices when the Dutch request fails, then recovers on reconnect', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValueOnce({ data: [milk] }).mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ data: [{ ...milk, title: 'Melk', lowPackPrice: 1.35 }] });
    const page = render(guides());
    expect(await screen.findByText(/£1.25/)).toBeVisible();
    page.rerender(guides('nl'));
    expect(await screen.findByRole('button', { name: 'Opnieuw proberen' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Melk/ })).toHaveAttribute('href', '/nl/guides/milk');
    expect(screen.queryByText(/1.25/)).toBeNull();
    expect(get.mock.calls[0][1]?.signal?.aborted).toBe(true);
    fireEvent(window, new Event('online'));
    expect(await screen.findByText(/€1.35/)).toBeVisible();
  });
});
