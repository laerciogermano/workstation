import { useIsRandomCallDisabled } from '@/features/random-call/availability'
import { Rail, type RailItem } from '@/shared/ui/Rail'

export type MenuId = 'random-call' | 'inicio' | 'configuracoes'

const RANDOM_CALL: RailItem = { id: 'random-call', label: 'Random Call', icon: 'shuffle', to: '/' }
const HOME: RailItem = { id: 'inicio', label: 'Início', icon: 'home', to: '/' }
const SETTINGS: RailItem = { id: 'configuracoes', label: 'Configurações', icon: 'user', to: '/conta' }

/** Só o que o EP02 entrega. Épicos posteriores ficam fora do menu. */
export function MainMenu({ activeId, always }: { activeId: MenuId; always?: boolean }) {
  const isDisabled = useIsRandomCallDisabled()
  return <Rail items={[isDisabled ? HOME : RANDOM_CALL, SETTINGS]} activeId={activeId} always={always} />
}
