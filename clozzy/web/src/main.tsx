import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { App } from '@/app/App'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/routes'
import { applyBrand, getBrand } from '@/shared/brand/brand'
import { applyTheme, getTheme } from '@/shared/theme/theme'
import '@/shared/ui/tokens.css'

applyBrand()
applyTheme(getTheme())
document.title = getBrand().name

const queryClient = createQueryClient()
const router = createBrowserRouter(routes)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App queryClient={queryClient} router={router} />
  </StrictMode>,
)
