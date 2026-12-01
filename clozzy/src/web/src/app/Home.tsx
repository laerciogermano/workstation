import { useIsRandomCallDisabled } from '@/features/random-call/availability'
import { HomePlaceholder } from './HomePlaceholder'

/** Tela de entrada. O Random Call é montado pelo `AppShell`; desligado na API, fica a tela provisória. */
export function Home() {
  return useIsRandomCallDisabled() ? <HomePlaceholder /> : null
}
