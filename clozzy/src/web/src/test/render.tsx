import { render } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { App } from '@/app/App'
import { createQueryClient } from '@/app/queryClient'
import { routes } from '@/app/routes'

/** O app inteiro, numa rota. */
export function renderApp(path = '/') {
  const queryClient = createQueryClient()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const view = render(<App queryClient={queryClient} router={router} />)
  return { ...view, queryClient, router }
}
