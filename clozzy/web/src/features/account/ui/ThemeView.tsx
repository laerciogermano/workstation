import type { Theme } from '@/shared/theme/theme'
import { Hint } from '@/shared/ui/Hint'
import { OptionList } from '@/shared/ui/OptionList'
import { Screen } from '@/shared/ui/Screen'
import { TopBar } from '@/shared/ui/TopBar'

type Props = {
  value: Theme
  onValueChange: (theme: Theme) => void
}

/** F05: tema do aparelho. */
export function ThemeView({ value, onValueChange }: Props) {
  return (
    <Screen header={<TopBar title="Tema" backTo="/conta" />}>
      <OptionList
        label="Tema"
        value={value}
        onValueChange={onValueChange}
        options={[
          { value: 'preto', title: 'Escuro', meta: 'padrão', icon: 'theme' },
          { value: 'branco-preto', title: 'Claro', meta: 'fundo branco', icon: 'theme' },
        ]}
      />
      <Hint>Vale neste aparelho. A chamada fica sempre escura.</Hint>
    </Screen>
  )
}
