# Componentes UI — Conta simplificada (EP01 · F01–F05)

**Escopo:** inventário mínimo para implementar o hub Conta (web/app shell).  
**Entradas:** [`screens.md`](screens.md) TELA-22 · wireframe [`wireframes/completo.html`](wireframes/completo.html)#ep01 · API [`backend/endpoints-conta-simplificada.md`](backend/endpoints-conta-simplificada.md) · boas práticas [`frontend/boas-praticas-componentes.md`](frontend/boas-praticas-componentes.md) · stack [`frontend/tecnologia.md`](frontend/tecnologia.md)  
**Stack FE:** React 19 · Vite · Router · Query — props/estados abaixo são o contrato de UI.

## Camadas

| Camada | Papel | Exemplos |
|--------|-------|----------|
| **Tokens** | Cor / tipo / espaço / raio da marca | `surface`, `text`, `accent`, Gabarito + Figtree |
| **Primitive** | UI reutilizável sem regra de negócio | `Button`, `Avatar`, `ListRow` |
| **Compound** | Estado compartilhado (sheet, editor) | `ConfirmSheet`, `AvatarEditor` |
| **Feature** | Liga API + navegação Conta | `SessionBootstrap`, `AccountHub`, telas F0x |

Estado de produto (JWT, `clientUuid`, `signedOut`) **fora** do design system.

## Tokens (mínimo)

| Token | Uso |
|-------|-----|
| `color.surface` / `color.ink` / `color.muted` | fundo, texto, meta |
| `color.accent` | CTA primary (marca) |
| `color.danger` | excluir / ações destrutivas |
| `font.display` / `font.ui` | Gabarito · Figtree |
| `space.*` / `radius.*` / `size.avatar.{sm,md,lg}` | layout |

## Primitives

| Componente | Props canônicas | Estados | Não faz |
|------------|-----------------|---------|---------|
| **Button** | `variant: primary \| ghost \| danger` · `size: sm \| md` · `disabled` · `loading` · `onPress` · `children` | idle / loading / disabled | Navegar / chamar API |
| **Avatar** | `src?: string` · `size` · `alt` · `onPress?` | image / placeholder | Upload |
| **ListRow** | `leading?` · `title` · `meta?` · `trailing?: 'chevron' \| ReactNode` · `onPress?` · `destructive?` | — | Fetch |
| **Text** | `as` · `tone: ink \| muted` · `weight` | — | — |
| **Skeleton** | `variant: avatar \| row \| block` | — | — |
| **Badge / UuidLabel** | `value: string` (sempre `Account.id`) | — | Exibir `clientUuid` |

a11y: nome acessível em `Avatar`/`Button`/`ListRow`; hit ≥ 44px mobile; `prefers-reduced-motion` em press.

## Compounds

### ConfirmSheet

Sair / desativar / excluir (F05).

| Prop | Tipo | Notas |
|------|------|-------|
| `open` | `boolean` | controlled |
| `onOpenChange` | `(open) => void` | |
| `title` / `body` | `string` | |
| `confirmLabel` | `string` | |
| `confirmVariant` | `primary \| danger` | excluir = `danger` |
| `onConfirm` | `() => void \| Promise` | feature chama API |
| `busy` | `boolean` | |

Compound opcional: `ConfirmSheet.Title` / `.Body` / `.Actions` se precisar slots.

### AvatarEditor

Pick → preview → confirmar/cancelar (F03). Persistência na feature.

| Prop | Tipo | Notas |
|------|------|-------|
| `value` / `defaultValue` | `string \| null` (URL) | controlled/uncontrolled |
| `onValueChange` | `(url \| null) => void` | preview local (`blob:`) ok |
| `onPickGallery` / `onPickCamera` | `() => void` | platform hooks |
| `onConfirm` / `onRemove` / `onCancel` | callbacks | |
| `status` | `idle \| picking \| uploading \| error` | |
| `errorCode?` | envelope API | `payload_too_large` · `unsupported_media_type` · `validation_error` |

### TabBar (mobile) / Rail (web)

| Prop | Tipo |
|------|------|
| `items` | `{ id, label, href }[]` |
| `activeId` | `string` (ex.: `conta`) |
| `onSelect` | `(id) => void` |

Não faz auth.

## Features / telas

| ID | Tela | Composição | API |
|----|------|------------|-----|
| **F01** | Sessão UUID | `SessionScreen`: `Text` + `UuidLabel(Account.id)` + `Button` entrar · sheet reativar se `account_deactivated` | `POST /v1/sessions` (+ `reactivate`) |
| **F02** | Hub Conta | `AccountHub`: `Avatar` + handle (`@voce` se null) + `ListRow`s (foto, completar*, crachá, notificações*, sair) + `TabBar`/`Rail` | `GET /v1/me` |
| **F03** | Foto de perfil | `AvatarEditor` + `Button` salvar/remover | `POST/DELETE /v1/me/avatar` |
| **F04** | Crachá | `BadgeCard`: `Avatar` + handle + `UuidLabel` + `Button` baixar/compartilhar (canvas no client) | só `GET /v1/me` |
| **F05** | Sair / desativar | lista de ações + `ConfirmSheet` por ação | `DELETE /sessions/current` · `POST /me/deactivate` · `DELETE /me` |

\*completar cadastro / notificações = deep-link EP21 / EP05 — row presente no wireframe; fora do escopo de mutação deste EP.

### SessionBootstrap (shell)

| Responsabilidade | Não faz |
|------------------|---------|
| Garante `clientUuid` local; se sem `signedOut`, `POST /sessions` 1×; guarda JWT; refresh em `401` | UI do hub |

### AccountHub

| Responsabilidade | Não faz |
|------------------|---------|
| Query `/me`; monta F02; navega F03–F05; optimistic sair | Primitivos genéricos |

## Mapa F → componentes

```text
SessionBootstrap
 └─ AppShell (TabBar | Rail)
     ├─ F01 SessionScreen          → Button, UuidLabel, ConfirmSheet(reativar)
     ├─ F02 AccountHub             → Avatar, ListRow, Skeleton
     ├─ F03 AvatarScreen           → AvatarEditor, Button
     ├─ F04 BadgeScreen            → Avatar, UuidLabel, Button
     └─ F05 AccountLifecycleScreen → ListRow, ConfirmSheet, Button
```

## Estados de tela (obrigatório)

| Tela | loading | empty | error (`error.code`) |
|------|---------|-------|----------------------|
| F01 | botão entrar `loading` | — | `rate_limited` · `account_deactivated` → sheet reativar · `validation_error` |
| F02 | `Skeleton` hub | handle null → `@voce`; avatar null → placeholder | `unauthorized` → bootstrap |
| F03 | `uploading` no editor | sem foto = placeholder | `payload_too_large` · `unsupported_media_type` |
| F04 | skeleton card | mesmos defaults F02 | idem F02 |
| F05 | `busy` no sheet | — | `unauthorized`; rollback UI se 4xx |

UI ramifica em **`error.code`**, não em string livre.

## Fora do EP01

Storybook completo · virtualização · TextField de handle · login e-mail (EP21) · kits Material/shadcn default sem tokens Clozzy.

## Rollback

Remover este arquivo e as linhas nos READMEs / anexo da atividade.
