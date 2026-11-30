const DEVICE_TOKEN = 'clozzy.deviceToken'
const SIGNED_OUT = 'clozzy.signedOut'

/** Única credencial gravada no navegador (D31). */
export const deviceTokenStore = {
  get: () => localStorage.getItem(DEVICE_TOKEN) ?? undefined,
  set: (token: string) => localStorage.setItem(DEVICE_TOKEN, token),
  clear: () => localStorage.removeItem(DEVICE_TOKEN),
}

/** Marcador sem segredo: a pessoa saiu deste aparelho (D35). */
export const signedOutStore = {
  key: SIGNED_OUT,
  get: () => localStorage.getItem(SIGNED_OUT) === '1',
  set: () => localStorage.setItem(SIGNED_OUT, '1'),
  clear: () => localStorage.removeItem(SIGNED_OUT),
}
