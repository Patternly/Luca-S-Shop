import * as SecureStore from 'expo-secure-store';

/** Sign-in tokens live in the phone's keychain / keystore. */
export const secret = {
  get: (k: string) => SecureStore.getItemAsync(k).catch(() => null),
  set: (k: string, v: string) => SecureStore.setItemAsync(k, v).catch(() => {}),
  del: (k: string) => SecureStore.deleteItemAsync(k).catch(() => {}),
};
