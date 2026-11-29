import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import '@/shared/ui/tokens.css'
import { Catalog } from './Catalog'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MemoryRouter initialEntries={['/conta']}>
      <Catalog />
    </MemoryRouter>
  </StrictMode>,
)
