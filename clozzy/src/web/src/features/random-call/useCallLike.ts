import { useEffect, useEffectEvent, useState } from 'react'
import type { AckResult } from './signaling'

export type LikeEvent = { type: 'liked' | 'mutual'; matchId: string }

/** A parte do socket que a curtida usa. */
export type LikeChannel = {
  send: (matchId: string) => Promise<AckResult>
  subscribe: (listener: (event: LikeEvent) => void) => () => void
}

type Likes = { matchId: string | null; iLiked: boolean; peerLiked: boolean; mutual: boolean }

const NONE: Likes = { matchId: null, iLiked: false, peerLiked: false, mutual: false }

/** Curtidas do par atual. Acabam com ele: o estado de outro `matchId` não vale. */
export function useCallLike(channel: LikeChannel, matchId: string | null) {
  const [likes, setLikes] = useState(NONE)
  const [isDisabled, setDisabled] = useState(false)
  function mark(id: string, changes: Partial<Likes>) {
    setLikes((last) => ({ ...(last.matchId === id ? last : { ...NONE, matchId: id }), ...changes }))
  }

  const onEvent = useEffectEvent((event: LikeEvent) => {
    if (event.matchId !== matchId) return
    mark(event.matchId, event.type === 'mutual' ? { mutual: true } : { peerLiked: true })
  })

  useEffect(() => channel.subscribe((event) => onEvent(event)), [channel])

  /** Devolve a recusa que a tela precisa avisar. */
  async function like() {
    if (!matchId) return undefined
    const code = await channel.send(matchId)
    if (code === 'like_disabled') setDisabled(true)
    // já curtido conta como curtido
    if (!code || code === 'already_liked') mark(matchId, { iLiked: true })
    return code === 'rate_limited' || code === 'timeout' ? code : undefined
  }

  return { ...(likes.matchId === matchId ? likes : NONE), isDisabled, like }
}
