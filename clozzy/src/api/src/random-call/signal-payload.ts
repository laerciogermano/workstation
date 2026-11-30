import { isUUID } from 'class-validator'

export const SIGNAL_MAX_BYTES = 16 * 1024

const DESCRIPTION_TYPES = ['offer', 'answer', 'pranswer', 'rollback']

type Description = { type: string; sdp?: string }
type Candidate = { candidate?: string; sdpMid?: string | null; sdpMLineIndex?: number | null; usernameFragment?: string | null }

export type SignalPayload = { matchId: string } & ({ description: Description } | { candidate: Candidate | null })

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

export function matchIdOf(body: unknown): string | null {
  return isObject(body) && typeof body.matchId === 'string' && isUUID(body.matchId) ? body.matchId : null
}

/** Só passa o que é SDP ou candidato ICE, até 16 KB. `null` = recusado. */
export function parseSignal(body: unknown): SignalPayload | null {
  const matchId = matchIdOf(body)
  if (!matchId || !isObject(body) || Buffer.byteLength(JSON.stringify(body)) > SIGNAL_MAX_BYTES) return null
  const { description, candidate } = body
  if (isDescription(description) && candidate === undefined) {
    return { matchId, description: { type: description.type, sdp: description.sdp } }
  }
  if (description !== undefined) return null
  if (candidate === null) return { matchId, candidate: null }
  return isCandidate(candidate) ? { matchId, candidate: pickCandidate(candidate) } : null
}

function isDescription(value: unknown): value is Description {
  if (!isObject(value) || typeof value.type !== 'string' || !DESCRIPTION_TYPES.includes(value.type)) return false
  return value.sdp === undefined || typeof value.sdp === 'string'
}

function isCandidate(value: unknown): value is Candidate {
  return isObject(value) && typeof value.candidate === 'string'
}

function pickCandidate({ candidate, sdpMid, sdpMLineIndex, usernameFragment }: Candidate): Candidate {
  return { candidate, sdpMid, sdpMLineIndex, usernameFragment }
}
