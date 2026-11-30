import { Button } from '@/shared/ui/Button'
import { Lede } from '@/shared/ui/Lede'
import { Screen } from '@/shared/ui/Screen'
import { TopBar } from '@/shared/ui/TopBar'

/** Tela inicial provisória do EP01 (RF-01 · D17). */
export function HomeView({ onSettings }: { onSettings: () => void }) {
  return (
    <Screen center header={<TopBar title="Início" />} dock={<Button onPress={onSettings}>Configurações</Button>}>
      <Lede title="Tela provisória." align="center">
        O resto do Clozzy chega nos próximos épicos.
      </Lede>
    </Screen>
  )
}
