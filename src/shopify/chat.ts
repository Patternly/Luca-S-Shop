import AsyncStorage from '@react-native-async-storage/async-storage';
import { brand } from '../brands';

/**
 * Shop chat ("Coach") through the Luca-S Hub, the same public API the website's Coach button uses
 * (Customer service → Shop chat in the hub). Aburel and the team answer there; answers show here.
 * No sign-in: a chat is an id + token kept on the phone.
 */
const API = 'https://app.luca-s.work/api/shopchat/public/';
const KEY = `hsc:${brand.shopDomain}`;

export type ChatSettings = { on: boolean; title: string; greeting: string; accent?: string; ask_email: boolean };
export type ChatMsg = { id: number; who: 'you' | 'us'; author: string | null; text: string; at: string };
export type ChatRef = { id: number; token: string };

async function call<T>(path: string, init?: { body?: Record<string, unknown>; query?: Record<string, string | number> }): Promise<T> {
  const q = new URLSearchParams({ shop: brand.shopDomain, ...Object.fromEntries(Object.entries(init?.query ?? {}).map(([k, v]) => [k, String(v)])) });
  const res = await fetch(API + path + (init?.body ? '' : `?${q}`), init?.body
    ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ shop: brand.shopDomain, ...init.body }) }
    : undefined);
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(j.error || `Chat is not reachable (${res.status})`), { status: res.status });
  return j as T;
}

export const chatSettings = () => call<{ settings: ChatSettings }>('settings').then((j) => j.settings);

export async function savedChat(): Promise<ChatRef | null> {
  try { return JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null'); } catch { return null; }
}
export const forgetChat = () => AsyncStorage.removeItem(KEY);

export async function startChat(): Promise<ChatRef> {
  const j = await call<{ chat: number; token: string }>('start', { body: { page: `${brand.name} app`, lang: 'en' } });
  const ref = { id: j.chat, token: j.token };
  await AsyncStorage.setItem(KEY, JSON.stringify(ref));
  return ref;
}

export const pollChat = (ref: ChatRef, after: number) =>
  call<{ messages: ChatMsg[]; status: string }>('poll', { query: { chat: ref.id, token: ref.token, after } });

export const sendChat = (ref: ChatRef, text: string) =>
  call<{ message: ChatMsg }>('send', { body: { chat: ref.id, token: ref.token, text, page: `${brand.name} app` } }).then((j) => j.message);

export const chatEmail = (ref: ChatRef, email: string) =>
  call<{ ok: boolean }>('email', { body: { chat: ref.id, token: ref.token, email } });
