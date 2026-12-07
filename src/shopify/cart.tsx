import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { brand } from '../brands';
import { shop } from './client';
import { CART_ADD, CART_CREATE, CART_GET, CART_UPDATE } from './queries';
import type { Cart } from './types';

const KEY = `cart:${brand.id}`;
type Added = { title: string; sub: string; image?: string; colour?: string };
type CartApi = {
  cart: Cart | null;
  busy: boolean;
  error?: string;
  lastAdded: Added | null;
  clearLastAdded: () => void;
  add: (lines: { merchandiseId: string; quantity: number }[], shown: Added) => Promise<boolean>;
  refresh: () => Promise<void>;
  setQty: (lineId: string, quantity: number) => Promise<void>;
};
const Ctx = createContext<CartApi | null>(null);

type Res = { cart: Cart | null; userErrors?: { message: string }[] };

/** Shopify cart: the basket lives in Shopify, and checkout is Shopify's own checkout page. */
export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [lastAdded, setLastAdded] = useState<Added | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(async (id) => {
      if (!id) return;
      try {
        const d = await shop<{ cart: Cart | null }>(CART_GET, { id });
        if (d.cart) setCart(d.cart); else AsyncStorage.removeItem(KEY);
      } catch { /* offline: keep empty until next action */ }
    }).catch(() => {});
  }, []);

  const keep = (c: Cart | null) => { setCart(c); if (c) AsyncStorage.setItem(KEY, c.id).catch(() => {}); };

  const add = useCallback<CartApi['add']>(async (lines, shown) => {
    setBusy(true); setError(undefined);
    try {
      let res: Res | null = null;
      // An old basket stops existing once its order is paid: start a new one instead of failing.
      if (cart) res = await shop<{ cartLinesAdd: Res | null }>(CART_ADD, { id: cart.id, lines }).then((d) => d.cartLinesAdd).catch(() => null);
      if (!res?.cart) res = (await shop<{ cartCreate: Res }>(CART_CREATE, { lines })).cartCreate;
      if (!res.cart) throw new Error(res.userErrors?.[0]?.message ?? 'Could not add this to the basket.');
      keep(res.cart);
      setLastAdded(shown);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    } finally { setBusy(false); }
  }, [cart]);



  /** After checkout closes: a paid basket no longer exists, so the app shows it empty. */
  const refresh = useCallback(async () => {
    if (!cart) return;
    try {
      const d = await shop<{ cart: Cart | null }>(CART_GET, { id: cart.id });
      if (d.cart) setCart(d.cart); else { setCart(null); AsyncStorage.removeItem(KEY).catch(() => {}); }
    } catch { /* offline: keep what we have */ }
  }, [cart]);

  const setQty = useCallback<CartApi['setQty']>(async (lineId, quantity) => {
    if (!cart) return;
    setBusy(true);
    try {
      const res = (await shop<{ cartLinesUpdate: Res }>(CART_UPDATE, { id: cart.id, lines: [{ id: lineId, quantity }] })).cartLinesUpdate;
      if (res.cart) keep(res.cart); else await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }, [cart, refresh]);

  return (
    <Ctx.Provider value={{ cart, busy, error, lastAdded, clearLastAdded: () => setLastAdded(null), add, setQty, refresh }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart outside CartProvider');
  return c;
}

export function freeDelivery(subtotal: number) {
  if (!(brand.freeDeliveryAt > 0)) return null;
  const left = brand.freeDeliveryAt - subtotal;
  return {
    pct: Math.max(0, Math.min(100, Math.round((subtotal / brand.freeDeliveryAt) * 100))),
    msg: left > 0 ? `£${left.toFixed(2)} away from free UK delivery` : 'You have free UK delivery',
  };
}
