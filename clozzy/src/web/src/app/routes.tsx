import type { RouteObject } from 'react-router'
import { NotFound } from './NotFound'
import { RouteError } from './RouteError'
import { SessionBootstrap } from './SessionBootstrap'

export const routes: RouteObject[] = [
  {
    element: <SessionBootstrap />,
    errorElement: <RouteError />,
    // a primeira tela ainda está baixando
    hydrateFallbackElement: <></>,
    children: [
      {
        path: '/entrar/cracha',
        lazy: async () => ({ Component: (await import('@/features/account/BadgeSignInScreen')).BadgeSignInScreen }),
      },
      {
        lazy: async () => ({ Component: (await import('./AppShell')).AppShell }),
        children: [
          { path: '/', lazy: async () => ({ Component: (await import('./Home')).Home }) },
          {
            path: '/conta',
            lazy: async () => ({ Component: (await import('@/features/account/SettingsScreen')).SettingsScreen }),
          },
          {
            path: '/conta/foto',
            lazy: async () => ({ Component: (await import('@/features/account/AvatarScreen')).AvatarScreen }),
          },
          {
            path: '/conta/nome',
            lazy: async () => ({ Component: (await import('@/features/account/NameScreen')).NameScreen }),
          },
          {
            path: '/conta/tema',
            lazy: async () => ({ Component: (await import('@/features/account/ThemeScreen')).ThemeScreen }),
          },
          {
            path: '/conta/cracha',
            lazy: async () => ({ Component: (await import('@/features/account/BadgeScreen')).BadgeScreen }),
          },
          {
            path: '/conta/denunciados',
            lazy: async () => ({
              Component: (await import('@/features/random-call/ReportsScreen')).ReportsScreen,
            }),
          },
          {
            path: '/conta/sair',
            lazy: async () => ({
              Component: (await import('@/features/account/AccountLifecycleScreen')).AccountLifecycleScreen,
            }),
          },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]
