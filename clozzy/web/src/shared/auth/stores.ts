// clientUuid e signedOut persistem; o JWT vive só na sessão do navegador.
// clientUuid vale como senha: nunca em URL ou log, só no body de POST /v1/sessions.
const CLIENT_UUID = 'clozzy.clientUuid'
const SIGNED_OUT = 'clozzy.signedOut'
const TOKEN = 'clozzy.token'

export const clientUuidStore = {
  getOrCreate() {
    let uuid = localStorage.getItem(CLIENT_UUID)
    if (!uuid) {
      uuid = crypto.randomUUID() // exige HTTPS ou localhost
      localStorage.setItem(CLIENT_UUID, uuid)
    }
    return uuid
  },
  clear: () => localStorage.removeItem(CLIENT_UUID),
}

export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN),
  set: (token: string) => sessionStorage.setItem(TOKEN, token),
  clear: () => sessionStorage.removeItem(TOKEN),
}

export const signedOutStore = {
  key: SIGNED_OUT,
  get: () => localStorage.getItem(SIGNED_OUT) === '1',
  set: () => localStorage.setItem(SIGNED_OUT, '1'),
  clear: () => localStorage.removeItem(SIGNED_OUT),
}
