import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button } from '@mui/material';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import { fetchProduct } from '../api/client';
import { useCountry } from '../context/CountryContext';
import { useLanguage } from '../context/LanguageContext';
import { useBasketStore } from '../store/basketStore';
import { collect } from '../utils/basketPlan';

type Entry = { id: string; quantity: number };
export function readWeekly(key: string): Entry[] {
  try {
    const rows = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(rows) && rows.every(r => typeof r?.id === 'string' && r.id.length &&
      Number.isSafeInteger(r.quantity) && r.quantity > 0) ? rows : [];
  } catch { return []; }
}

export function WeeklyList() {
  const { country } = useCountry(), { t } = useLanguage();
  const items = useBasketStore(state => state.items);
  const key = 'compear-weekly-list-' + country.code;
  const [list, setList] = useState(() => readWeekly(key));
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), [key]);

  const save = (remove: boolean) => {
    if (list.length && !window.confirm(t(remove ? 'shop.remove' : 'shop.overwrite'))) return;
    const entries = items.map(({ product, quantity }) => ({ id: product.id, quantity }));
    try {
      if (remove) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(entries));
      setList(remove ? [] : entries);
      setStatus(remove ? '' : 'shop.saved');
    } catch { setStatus('shop.savedError'); }
  };

  const restore = async () => {
    const controller = new AbortController();
    running.current = controller;
    setBusy(true);
    try {
      const current = await collect(list, async ({ id, quantity }) =>
        ({ product: await fetchProduct(id, country.code), quantity }), controller.signal);
      if (controller.signal.aborted || useBasketStore.getState().items.length) return;
      if (current.some(({ product }, index) => !product || product.id !== list[index].id)) {
        setStatus('shop.missing');
        return;
      }
      useBasketStore.setState({ items: current });
    } catch {
      controller.abort();
      setStatus('shop.missing');
    } finally { setBusy(false); }
  };

  if (!items.length && !list.length) return null;
  return <Box sx={{ my: 1.5 }}>
    <Button startIcon={<BookmarkBorderIcon />} disabled={busy} sx={{ minHeight: 44 }}
      onClick={() => items.length ? save(false) : void restore()}>
      {items.length ? t('shop.save') : t('shop.restore') + ' (' + list.length + ')'}
    </Button>
    {!!list.length && <Button disabled={busy} color="inherit" sx={{ minHeight: 44 }} onClick={() => save(true)}>
      {t('shop.forget')}
    </Button>}
    {status && <Alert severity={status === 'shop.saved' ? 'success' : 'warning'}>{t(status)}</Alert>}
  </Box>;
}
