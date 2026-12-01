const SIGNED_OUT = 'clozzy.signedOut'

/** Marcador sem segredo. A credencial fica só no cookie HttpOnly. */
export const signedOutStore = {
  key: SIGNED_OUT,
  get: () => localStorage.getItem(SIGNED_OUT) === '1',
  set: () => localStorage.setItem(SIGNED_OUT, '1'),
  clear: () => localStorage.removeItem(SIGNED_OUT),
}
