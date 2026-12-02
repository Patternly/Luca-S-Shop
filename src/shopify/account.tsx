import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { brand } from '../brands';
import ids from '../../customer-account.json';
import { secret } from './store';

// Shopify Customer Account API (https://shopify.dev/docs/api/customer): the shop's own sign-in page opens in the
// phone's secure browser sheet, so every option switched on in Shopify (email code, Shop, Google...) works, and
// the app gets a token to read the customer's name and orders. Public client with PKCE: no secret in the app.
const cfg = (ids as Record<string, { clientId: string; shopId: string; domain: string }>)[brand.id];
export const accountReady = !!(cfg?.clientId && cfg?.shopId && cfg?.domain);
const REDIRECT = `shop.${cfg?.shopId}.app://callback`;
const KEY = `acct.${brand.id}`;

type Tokens = { access: string; refresh?: string; id?: string; exp: number };
export type Order = { id: string; name: string; processedAt: string; totalPrice: { amount: string; currencyCode: string }; statusPageUrl: string | null };
export type Customer = { firstName: string | null; lastName: string | null; email: string | null };

type Endpoints = { authorization_endpoint: string; token_endpoint: string; end_session_endpoint?: string; graphql: string };
let endpoints: Promise<Endpoints> | null = null;
function discover() {
  endpoints ??= (async () => {
    const [oid, api] = await Promise.all([
      fetch(`https://${cfg.domain}/.well-known/openid-configuration`).then((r) => r.json()),
      fetch(`https://${cfg.domain}/.well-known/customer-account-api`).then((r) => r.json()),
    ]);
    if (!oid.authorization_endpoint || !oid.token_endpoint || !api.graphql_api) throw new Error('Sign-in is not set up for this shop');
    return { authorization_endpoint: oid.authorization_endpoint, token_endpoint: oid.token_endpoint, end_session_endpoint: oid.end_session_endpoint, graphql: api.graphql_api };
  })().catch((e) => { endpoints = null; throw e; });
  return endpoints;
}

const b64url = (s: string) => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function randomString(bytes = 32) {
  const a = Crypto.getRandomBytes(bytes);
  let bin = ''; a.forEach((x) => { bin += String.fromCharCode(x); });
  return b64url(btoa(bin));
}
const form = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');

async function tokenCall(body: Record<string, string>): Promise<Tokens> {
  const ep = await discover();
  const res = await fetch(ep.token_endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ client_id: cfg.clientId, ...body }) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.access_token) throw new Error(j.error_description || j.error || `Sign-in answered ${res.status}`);
  return { access: j.access_token, refresh: j.refresh_token ?? body.refresh_token, id: j.id_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
}

type Ctx = {
  ready: boolean; signedIn: boolean; busy: boolean; error: string | null;
  customer: Customer | null; orders: Order[] | null;
  signIn: () => Promise<void>; signOut: () => Promise<void>; reload: () => Promise<void>;
  /** a fresh access token for the checkout, or null when signed out */
  token: () => Promise<string | null>;
};
const AccountCtx = createContext<Ctx | null>(null);
export const useAccount = () => useContext(AccountCtx)!;

export function AccountProvider({ children }: { children: ReactNode }) {
  const tokens = useRef<Tokens | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [ready, setReady] = useState(!accountReady);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);

  const save = useCallback(async (t: Tokens | null) => {
    tokens.current = t; setSignedIn(!!t);
    if (t) await secret.set(KEY, JSON.stringify(t)); else { await secret.del(KEY); setCustomer(null); setOrders(null); }
  }, []);

  // One refresh at a time: Shopify replaces the refresh token on use, so two at once would sign the customer out.
  const refreshing = useRef<Promise<string | null> | null>(null);
  const token = useCallback(async () => {
    const t = tokens.current;
    if (!t) return null;
    if (t.exp - Date.now() > 60_000) return t.access;
    if (!t.refresh) { await save(null); return null; }
    refreshing.current ??= (async () => {
      try { const n = await tokenCall({ grant_type: 'refresh_token', refresh_token: t.refresh! }); await save({ ...n, id: n.id ?? t.id }); return n.access; }
      catch { await save(null); return null; }
      finally { refreshing.current = null; }
    })();
    return refreshing.current;
  }, [save]);

  const ask = useCallback(async <T,>(query: string): Promise<T | null> => {
    const at = await token(); if (!at) return null;
    const ep = await discover();
    const res = await fetch(ep.graphql, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: at }, body: JSON.stringify({ query }) });
    if (res.status === 401) { await save(null); return null; }
    const j = await res.json().catch(() => null);
    return (j?.data as T) ?? null;
  }, [token, save]);

  // Two small questions, so one unknown field can never blank the whole page.
  const reload = useCallback(async () => {
    const [me, list] = await Promise.all([
      ask<{ customer: { firstName: string | null; lastName: string | null; emailAddress: { emailAddress: string } | null } }>('{ customer { firstName lastName emailAddress { emailAddress } } }').catch(() => null),
      ask<{ customer: { orders: { nodes: Order[] } } }>('{ customer { orders(first: 20, sortKey: PROCESSED_AT, reverse: true) { nodes { id name processedAt totalPrice { amount currencyCode } statusPageUrl } } } }').catch(() => null),
    ]);
    if (me?.customer) setCustomer({ firstName: me.customer.firstName, lastName: me.customer.lastName, email: me.customer.emailAddress?.emailAddress ?? null });
    setOrders(list?.customer?.orders.nodes ?? []);
  }, [ask]);

  useEffect(() => {
    if (!accountReady) return;
    (async () => {
      const raw = await secret.get(KEY);
      if (raw) { try { tokens.current = JSON.parse(raw); setSignedIn(true); } catch { /* start signed out */ } }
      setReady(true);
      if (tokens.current) reload().catch(() => {});
    })();
  }, [reload]);

  const signIn = useCallback(async () => {
    if (!accountReady || busy) return;
    setBusy(true); setError(null);
    try {
      const ep = await discover();
      const verifier = randomString(48), state = randomString(16);
      const challenge = b64url(await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 }));
      const url = `${ep.authorization_endpoint}?${form({ client_id: cfg.clientId, response_type: 'code', redirect_uri: REDIRECT, scope: 'openid email customer-account-api:full', state, code_challenge: challenge, code_challenge_method: 'S256' })}`;
      const out = await WebBrowser.openAuthSessionAsync(url, REDIRECT);
      if (out.type !== 'success') return; // closed the sheet: not an error
      const q = out.url.split('?')[1]?.split('#')[0] ?? '';
      const p = Object.fromEntries(q.split('&').map((kv) => kv.split('=').map(decodeURIComponent) as [string, string]));
      if (p.error) throw new Error(p.error_description || p.error);
      if (!p.code || p.state !== state) throw new Error('Sign-in was interrupted. Please try again.');
      await save(await tokenCall({ grant_type: 'authorization_code', code: p.code, redirect_uri: REDIRECT, code_verifier: verifier }));
      await reload();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not sign in'); }
    finally { setBusy(false); }
  }, [busy, save, reload]);

  const signOut = useCallback(async () => {
    const t = tokens.current;
    await save(null);
    try { const ep = await discover(); if (ep.end_session_endpoint && t?.id) await fetch(`${ep.end_session_endpoint}?${form({ id_token_hint: t.id })}`); } catch { /* signed out on the phone either way */ }
  }, [save]);

  const value = useMemo(() => ({ ready, signedIn, busy, error, customer, orders, signIn, signOut, reload, token }), [ready, signedIn, busy, error, customer, orders, signIn, signOut, reload, token]);
  return <AccountCtx.Provider value={value}>{children}</AccountCtx.Provider>;
}
