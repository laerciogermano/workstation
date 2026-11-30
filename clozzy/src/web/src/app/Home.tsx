import { useIsRandomCallDisabled } from '@/features/random-call/availability'
import { RandomCallScreen } from '@/features/random-call/RandomCallScreen'
import { HomePlaceholder } from './HomePlaceholder'

/** Tela de entrada: o Random Call; desligado na API, fica a tela provisória. */
export function Home() {
  return useIsRandomCallDisabled() ? <HomePlaceholder /> : <RandomCallScreen />
}
