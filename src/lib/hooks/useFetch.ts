/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";

type Options<T> = {
  enabled?: boolean;
  transform?: (data: unknown) => T;
};

export function useFetch<T = unknown>(url: string, options: Options<T> = {}) {
  const { enabled = true, transform } = options;
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setIsLoading(true);
    fetch(url)
      .then(async (res) => {
        if (!res.ok) throw new Error(await res.text());
        const json = await res.json();
        if (cancelled) return;
        setData(transform ? transform(json) : (json as T));
        setError(null);
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [url, enabled, transform]);

  return { data, isLoading, error, setData };
}
