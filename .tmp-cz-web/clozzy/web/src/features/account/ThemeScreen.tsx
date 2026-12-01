import { useTheme } from '@/shared/theme/theme'
import { ThemeView } from './ui/ThemeView'
import { useScreenTitle } from './useScreenTitle'

/** F05: tema deste aparelho. Sem API. */
export function ThemeScreen() {
  const [theme, setTheme] = useTheme()
  useScreenTitle('Tema')
  return <ThemeView value={theme} onValueChange={setTheme} />
}
