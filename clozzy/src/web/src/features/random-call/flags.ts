/** Chaves de rollback da web. Ligadas, salvo `false` no `.env` do build. */
export const FACE_GATE_ENABLED = import.meta.env.VITE_FACE_GATE_ENABLED !== 'false'
/** RN-11: a chamada continua com a Conta aberta */
export const CALL_PERSIST_UNDER_ACCOUNT = import.meta.env.VITE_CALL_PERSIST_UNDER_ACCOUNT !== 'false'
