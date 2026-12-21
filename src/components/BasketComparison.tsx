import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Chip, Paper, Typography } from '@mui/material';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import { fetchCompare } from '../api/client';
import { useCountry } from '../context/CountryContext';
import { useLanguage } from '../context/LanguageContext';
import type { BasketItem } from '../store/basketStore';
import { basketPlan, collect, PriceBook } from '../utils/basketPlan';
import { formatMoney } from '../utils/formatMoney';

function readStores(key: string): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(list) ? list.filter(value => typeof value === 'string') : [];
  } catch { return []; }
}

export function BasketComparison({ items }: { items: BasketItem[] }) {
  const { country } = useCountry(), { t } = useLanguage();
  const key = 'compear-preferred-stores-' + country.code;
  const [preferred, setPreferred] = useState(() => readStores(key));
  const [prices, setPrices] = useState<PriceBook | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const compare = async () => {
    const controller = new AbortController();
    request.current = controller;
    setPrices(null);
    setFailed(false);
    setBusy(true);
    try {
      const pairs = await collect(items, async ({ product }) => {
        const offers = await fetchCompare(product.canonicalName || product.productName, product.identityKey, country.code);
        return [product.id, offers] as const;
      }, controller.signal);
      if (!controller.signal.aborted) setPrices(Object.fromEntries(pairs));
    } catch {
      controller.abort();
      setFailed(true);
    } finally { setBusy(false); }
  };
  const toggle = (store: string) => {
    const next = preferred.includes(store) ? preferred.filter(s => s !== store) : [...preferred, store];
    setPreferred(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* still usable in memory */ }
  };
  const money = (minor: number) => formatMoney(minor / 100, country.code);
  const stores = [...new Set([...preferred, ...Object.values(prices ?? {}).flat().map(p => p.store)])].sort();
  const plan = prices && basketPlan(items, prices, preferred);

  return <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, my: 2 }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
      <Typography variant="h5" component="h2" color="primary.dark">{t('shop.prices')}</Typography>
      <Button variant="contained" sx={{ minHeight: 44 }} startIcon={<CompareArrowsIcon />} onClick={compare} disabled={busy}>
        {t(busy ? 'search.searching' : 'shop.refresh')}
      </Button>
    </Box>
    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{t('shop.terms')}</Typography>
    {failed && <Alert severity="warning">{t('shop.failure')}</Alert>}
    {prices && <>
      <Typography sx={{ mt: 2 }} fontWeight={750}>{t('shop.fav')}</Typography>
      <Typography variant="body2" color="text.secondary">{t('shop.scope')}</Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 1.5 }}>
        {stores.map(store => <Chip key={store} label={store} onClick={() => toggle(store)} aria-pressed={preferred.includes(store)}
          color="primary" variant={preferred.includes(store) ? 'filled' : 'outlined'} sx={{ minHeight: 44 }} />)}
      </Box>
      <Box aria-live="polite">
        {!plan ? <Alert severity="info">{t('shop.partial')}</Alert> : <>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1 }}>
            <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'primary.dark', color: 'white' }}>
              <Typography variant="body2">{t('shop.split')}</Typography>
              <Typography fontSize="1.6rem" fontWeight={800}>{money(plan.total)}</Typography>
              {plan.savings > 0 && <Typography variant="body2">{t('basket.savings').replace('{amount}', money(plan.savings))}</Typography>}
            </Box>
            <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'background.default' }}>
              {plan.single ? <>
                <Typography variant="body2">{t('shop.single')} · {plan.single.store}</Typography>
                <Typography fontSize="1.6rem" fontWeight={800}>{money(plan.single.total)}</Typography>
              </> : <Typography>{t('shop.incomplete')}</Typography>}
            </Box>
          </Box>
          <Typography sx={{ mt: 2 }} fontWeight={750}>{t('shop.showPlan')}</Typography>
          {plan.split.sort((a,b) => a.product.store.localeCompare(b.product.store)).map(({product, quantity, cost}, index) =>
            <Box key={index} sx={{ py: 1, borderTop: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <Box><Typography variant="body2" color="primary.dark" fontWeight={750}>{product.store}</Typography>
                <Typography variant="body2">{quantity} × {product.productName} · {product.packageSize}</Typography>
              </Box>
              <Typography fontWeight={750}>{money(cost)}</Typography>
            </Box>)}
        </>}
      </Box>
    </>}
  </Paper>;
}
