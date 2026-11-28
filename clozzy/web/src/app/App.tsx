import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import type { ComponentProps } from 'react'
// de 'react-router' (não '/dom'): no Vitest o '/dom' carrega uma 2ª cópia e o Outlet fica vazio
import { RouterProvider } from 'react-router'

type Props = {
  queryClient: QueryClient
  router: ComponentProps<typeof RouterProvider>['router']
}

export function App({ queryClient, router }: Props) {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
