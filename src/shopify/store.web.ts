/** Web preview only: the session lasts for the tab. */
const g = globalThis as unknown as { sessionStorage?: Storage };
export const secret = {
  get: async (k: string) => g.sessionStorage?.getItem(k) ?? null,
  set: async (k: string, v: string) => { g.sessionStorage?.setItem(k, v); },
  del: async (k: string) => { g.sessionStorage?.removeItem(k); },
};
