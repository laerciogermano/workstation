import { useNavigate } from 'react-router'
import { HomeView } from '@/features/account/ui/HomeView'
import { useScreenTitle } from '@/features/account/useScreenTitle'

/** Lugar do Random Call até o EP02. */
export function HomePlaceholder() {
  const navigate = useNavigate()
  useScreenTitle('Random Call')
  return <HomeView onSettings={() => navigate('/conta')} />
}
