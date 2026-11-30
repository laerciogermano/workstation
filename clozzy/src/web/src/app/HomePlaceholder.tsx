import { useNavigate } from 'react-router'
import { HomeView } from '@/features/account/ui/HomeView'
import { useScreenTitle } from '@/features/account/useScreenTitle'

/** Tela inicial até o próximo épico. */
export function HomePlaceholder() {
  const navigate = useNavigate()
  useScreenTitle('Início')
  return <HomeView onSettings={() => void navigate('/conta')} />
}
