import { Button } from '@/shared/ui/Button'
import { Lede } from '@/shared/ui/Lede'
import { Screen } from '@/shared/ui/Screen'

/** Lugar do Random Call até o EP02. */
export function HomeView({ onSettings }: { onSettings: () => void }) {
  return (
    <Screen center dock={<Button onPress={onSettings}>Configurações</Button>}>
      <Lede title="Random Call" align="center">
        Chega no próximo épico.
      </Lede>
    </Screen>
  )
}
