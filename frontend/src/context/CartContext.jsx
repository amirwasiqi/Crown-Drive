import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../lib/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const CART_TOKEN = 'autolux_cart';

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], subtotal: 0, count: 0 });
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingProduct, setPendingProduct] = useState(null);

  const apply = useCallback((data) => {
    if (!data) return;
    if (data.token) localStorage.setItem(CART_TOKEN, data.token);
    setCart({ items: data.items || [], subtotal: data.subtotal || 0, count: data.count || 0, cart_id: data.cart_id });
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/cart');
      apply(res.data.data);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [apply]);

  useEffect(() => { refresh(); }, [refresh]);

  const prevUser = useMemo(() => ({ id: user?.id }), [user?.id]);
  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const res = await api.post('/cart/merge');
        apply(res.data.data);
      } catch { /* ignore */ }
    })();
  }, [prevUser.id, apply, user]);

  const add = useCallback(async (productId, qty = 1) => {
    setPendingProduct(productId);
    try {
      const res = await api.post('/cart/items', { productId, qty });
      apply(res.data.data);
      setDrawerOpen(true);
      return res.data.data;
    } finally {
      setPendingProduct(null);
    }
  }, [apply]);

  const update = useCallback(async (productId, qty) => {
    const res = await api.patch(`/cart/items/${productId}`, { qty });
    apply(res.data.data);
  }, [apply]);

  const remove = useCallback(async (productId) => {
    const res = await api.delete(`/cart/items/${productId}`);
    apply(res.data.data);
  }, [apply]);

  const clear = useCallback(async () => {
    const res = await api.delete('/cart');
    apply(res.data.data);
  }, [apply]);

  const value = useMemo(() => ({
    ...cart,
    loading,
    pendingProduct,
    add,
    update,
    remove,
    clear,
    refresh,
    drawerOpen,
    openDrawer: () => setDrawerOpen(true),
    closeDrawer: () => setDrawerOpen(false),
  }), [cart, loading, pendingProduct, add, update, remove, clear, refresh, drawerOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
