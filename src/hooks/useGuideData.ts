import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';

type Loader<T> = (signal: AbortSignal) => Promise<T>;

// Guide content is local. Prices are optional and belong only to the current
// country/topic, even during the render before the previous effect cleans up.
export function useGuideData<T>(load: Loader<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ load: Loader<T>; attempt: number; data?: T }>();
  const current = result?.load === load && result.attempt === attempt ? result : undefined;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number | undefined;
    async function request(canRetry: boolean) {
      try {
        const data = await load(signal);
        if (!signal.aborted) setResult({ load, attempt, data });
      } catch (error) {
        if (signal.aborted) return;
        // One delayed retry for a network failure, timeout or server error.
        // Don't automatically repeat client errors such as a rate limit.
        if (canRetry && isAxiosError(error) && (!error.response || error.response.status >= 500)) {
          timer = window.setTimeout(() => void request(false), 1500);
          return;
        }
        setResult({ load, attempt });
      }
    }
    void request(true);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [load, attempt]);

  const failed = !!current && current.data === undefined;
  useEffect(() => {
    if (!failed) return;
    const onReconnect = () => setAttempt(n => n + 1);
    window.addEventListener('online', onReconnect);
    return () => window.removeEventListener('online', onReconnect);
  }, [failed]);

  return { data: current?.data, loading: !current, failed, retry: () => setAttempt(n => n + 1) };
}
