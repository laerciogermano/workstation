import { useNavigate } from 'react-router'
import { HomeView } from '@/features/account/ui/HomeView'
import { useScreenTitle } from '@/features/account/useScreenTitle'

/** Entrada com o Random Call desligado. */
export function HomePlaceholder() {
  const navigate = useNavigate()
  useScreenTitle('Início')
  return <HomeView onSettings={() => void navigate('/conta')} />
}
