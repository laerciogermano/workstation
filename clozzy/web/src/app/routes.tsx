import { Navigate, type RouteObject } from 'react-router'
import { AccountHub } from '@/features/account/AccountHub'
import { AccountLifecycleScreen } from '@/features/account/AccountLifecycleScreen'
import { AvatarScreen } from '@/features/account/AvatarScreen'
import { BadgeScreen } from '@/features/account/BadgeScreen'
import { SessionScreen } from '@/features/account/SessionScreen'
import { AppShell } from './AppShell'
import { SessionBootstrap } from './SessionBootstrap'

export const routes: RouteObject[] = [
  {
    element: (
      <SessionBootstrap>
        <AppShell />
      </SessionBootstrap>
    ),
    children: [
      { path: '/conta', element: <AccountHub /> },
      { path: '/conta/sessao', element: <SessionScreen /> },
      { path: '/conta/foto', element: <AvatarScreen /> },
      { path: '/conta/cracha', element: <BadgeScreen /> },
      { path: '/conta/sair', element: <AccountLifecycleScreen /> },
      { path: '*', element: <Navigate to="/conta" replace /> },
    ],
  },
]
