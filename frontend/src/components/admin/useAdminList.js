import { useCallback, useEffect, useState } from 'react';
import { api, apiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

/**
 * Paginated admin list loader. Keeps query params, pagination and a
 * mutation-friendly `reload` in one place so every management table behaves
 * the same way.
 */
export default function useAdminList(endpoint, { initialParams = {}, limit = 20 } = {}) {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useState({ page: 1, limit, ...initialParams });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined),
    );
    api.get(endpoint, { params: clean })
      .then((res) => {
        if (!active) return;
        const payload = res.data || {};
        setRows(payload.data || []);
        setMeta(payload.meta || { total: (payload.data || []).length, page: 1, pages: 1 });
        setSummary(payload.summary || null);
      })
      .catch((err) => {
        if (active) toast.error(apiError(err, 'We could not load these records.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [endpoint, params, tick, toast]);

  const update = useCallback((patch) => {
    setParams((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));
  }, []);

  const setPage = useCallback((page) => {
    setParams((prev) => ({ ...prev, page }));
  }, []);

  const reload = useCallback(() => setTick((value) => value + 1), []);

  return { rows, meta, summary, loading, params, update, setPage, reload };
}
