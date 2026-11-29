import type { RouteObject } from 'react-router'
import { AppShell } from './AppShell'
import { NotFound, RouteError } from './RouteError'
import { SessionBootstrap } from './SessionBootstrap'

export const routes: RouteObject[] = [
  {
    element: <SessionBootstrap />,
    errorElement: <RouteError />,
    children: [
      {
        path: '/entrar/cracha',
        lazy: () => import('@/features/account/BadgeSignInScreen').then((module) => ({ Component: module.BadgeSignInScreen })),
      },
      {
        element: <AppShell />,
        children: [
          { path: '/', lazy: () => import('./HomePlaceholder').then((module) => ({ Component: module.HomePlaceholder })) },
          {
            path: '/conta',
            lazy: () => import('@/features/account/SettingsScreen').then((module) => ({ Component: module.SettingsScreen })),
          },
          {
            path: '/conta/foto',
            lazy: () => import('@/features/account/AvatarScreen').then((module) => ({ Component: module.AvatarScreen })),
          },
          {
            path: '/conta/nome',
            lazy: () => import('@/features/account/NameScreen').then((module) => ({ Component: module.NameScreen })),
          },
          {
            path: '/conta/tema',
            lazy: () => import('@/features/account/ThemeScreen').then((module) => ({ Component: module.ThemeScreen })),
          },
          {
            path: '/conta/cracha',
            lazy: () => import('@/features/account/BadgeScreen').then((module) => ({ Component: module.BadgeScreen })),
          },
          {
            path: '/conta/sair',
            lazy: () => import('@/features/account/AccountLifecycleScreen').then((module) => ({ Component: module.AccountLifecycleScreen })),
          },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]
