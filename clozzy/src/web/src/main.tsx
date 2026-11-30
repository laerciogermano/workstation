import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { App } from '@/app/App'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/routes'
import { applyBrand } from '@/shared/brand/brand'
import { applyTheme, getTheme } from '@/shared/theme/theme'
import '@/shared/ui/tokens.css'

applyBrand()
applyTheme(getTheme())

const root = document.getElementById('root')
if (!root) throw new Error('#root ausente')

createRoot(root).render(
  <StrictMode>
    <App queryClient={createQueryClient()} router={createBrowserRouter(routes)} />
  </StrictMode>,
)
