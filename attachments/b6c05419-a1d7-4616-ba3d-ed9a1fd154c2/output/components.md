# Componentes UI — Conta simplificada (EP01 · F01–F05)

**Escopo:** inventário mínimo para implementar o EP01 na web (React 19 · Vite · Router · Query).  
**Entradas:** [`screens.md`](../../../clozzy/docs/screens.md) TELA-22 · wireframe [`wireframes/completo.html`](../../../clozzy/docs/wireframes/completo.html)#ep01 · [`prototipo-hifi/`](../../../clozzy/docs/prototipo-hifi/README.md) · API [`backend/endpoints-conta-simplificada.md`](../../../clozzy/docs/backend/endpoints-conta-simplificada.md) · stack [`frontend/tecnologia.md`](../../../clozzy/docs/frontend/tecnologia.md) · boas práticas [`frontend/boas-praticas-componentes.md`](../../../clozzy/docs/frontend/boas-praticas-componentes.md)  
**Precedência:** comportamento = API · telas = wireframe · visual = [identidade final](../../../clozzy/marca/identidade-final/BRAND.md).

## Camadas

| Camada | Pasta | Componentes |
|--------|-------|-------------|
| **Tokens** | `shared/ui/tokens.css` | marca |
| **Primitive** | `shared/ui` | `Button` · `Avatar` · `ListRow` · `Text` · `Skeleton` · `UuidLabel` · `TopBar` · `Notice` |
| **Compound** | `shared/ui` | `ConfirmSheet` · `AvatarEditor` · `TabBar`/`Rail` |
| **Feature** | `app` · `features/account` | `SessionBootstrap` · `AppShell` · 5 telas |

Estado de produto (JWT, `clientUuid`, `signedOut`) **fora** de `shared/ui`.

## Tokens

Fonte: [`tokens.css`](../../../clozzy/marca/identidade-final/tokens.css). Tema padrão `preto`; não criar cor nova.

| Alias | Token da marca |
|-------|----------------|
| `color.surface` · `color.surface2` | `--superficie` · `--superficie-2` |
| `color.title` · `color.ink` · `color.muted` | `--titulo` · `--texto` · `--apoio` |
| `color.accent` · `color.accentInk` | `--botao` · `--botao-texto` (no preto: branco com texto preto) |
| `color.chip` · `color.line` | `--chip` · `--linha` |
| `font.display` · `font.ui` | Gabarito · Figtree (`--cz-fonte-*`) |
| `space.*` · `radius.*` · duração | `--cz-esp-*` · `--cz-raio-*` · `--cz-dur-*` |
| `size.avatar.{sm,md,lg,xl}` | 44 · 64 (hub) · 104 (crachá) · 184 (editor) |

A marca **não tem cor de perigo** e não usa rosa em botão no preto: ação destrutiva se distingue por texto e confirmação.

## Primitives

| Componente | Props | Estados / regra |
|------------|-------|-----------------|
| **Button** | `variant: primary \| sec \| ghost \| text` · `size: sm \| md` · `type` · `disabled` · `loading` · `onPress` · `children` | `loading` desabilita e marca `aria-busy`; não navega nem chama API |
| **Avatar** | `src?` · `size` · `alt` · `onPress?` · `onError?` | imagem / placeholder; com `onPress` vira `<button>` |
| **ListRow** | `leading?` · `title` · `meta?` · `trailing?: 'chevron' \| ReactNode` · `to?` · `onPress?` · `disabled?` | `to` = link do Router; `onPress` = botão |
| **Text** | `as` · `tone: ink \| muted` · `weight` | — |
| **Skeleton** | `variant: avatar \| row \| block` | — |
| **UuidLabel** | `value` (sempre `Account.id`) | exibe truncado; **nunca** `clientUuid` |
| **TopBar** | `title` · `backTo?` · `trailing?` | F02 sem voltar; F03–F05 com voltar |
| **Notice** | `tone: info \| error` · `children` · `action?: { label, onPress }` | `role="status"` / `role="alert"`; ação = tentar de novo |

a11y: nome acessível em `Avatar`/`Button`/`ListRow`; hit ≥ 44px; `prefers-reduced-motion` no press.

## Compounds

### ConfirmSheet

`<dialog>` com `showModal()` (foco preso e Esc). Controlado.

| Prop | Tipo | Notas |
|------|------|-------|
| `open` · `onOpenChange` | `boolean` · `(open) => void` | não fecha enquanto `busy` |
| `title` · `body` · `confirmLabel` | `string` | `body` diz a consequência |
| `onConfirm` | `() => void` | a feature chama a API |
| `busy` | `boolean` | |
| `errorCode?` | `string` | `Notice` dentro da sheet |

### AvatarEditor

Escolher + preview. Salvar e remover ficam na tela.

| Prop | Tipo | Notas |
|------|------|-------|
| `currentUrl` | `string \| null` | `Account.avatar.url` |
| `value` · `onValueChange` | `File \| null` · `(file) => void` | preview com `createObjectURL` (revogar ao trocar/desmontar) |
| `onInvalid` | `(code) => void` | `unsupported_media_type` (fora de JPEG/PNG/WebP) · `payload_too_large` (> 5 MiB) |
| `disabled` | `boolean` | durante upload/remoção |

Galeria = `<input type="file" accept="image/jpeg,image/png,image/webp">` · câmera = o mesmo com `capture="user"` (no desktop abre o seletor de arquivo).

### TabBar (mobile) / Rail (web)

Props: `items: { id, label, to? }[]` · `activeId`. Item sem `to` fica desabilitado.  
Itens: Random Call · Shorts · Lives · Explorar · + · Direct · **Conta** (só Conta ativo no EP01). Aparece **somente no F02**, como no wireframe.

## Features / telas

| F | Tela · rota | Composição | API |
|---|-------------|------------|-----|
| **F01** | `SessionScreen` · `/conta/sessao` | **ativa:** `Text` + `UuidLabel` + `Button` ver minha conta · **saiu:** `Text` + `Button` entrar (sem UUID: não há sessão) + `ConfirmSheet` reativar | `POST /v1/sessions` (`reactivate`) |
| **F02** | `AccountHub` · `/conta` | `TopBar` + `Avatar` + handle + `ListRow`s (foto, completar cadastro*, crachá, notificações*, sair) + `TabBar`/`Rail` | `GET /v1/me` |
| **F03** | `AvatarScreen` · `/conta/foto` | `TopBar` + `AvatarEditor` + salvar (`primary`, só com arquivo) + remover (`text`, só com foto) | `POST` / `DELETE /v1/me/avatar` |
| **F04** | `BadgeScreen` · `/conta/cracha` | `TopBar` + `BadgeCard` (`Avatar` + handle + `UuidLabel`) + baixar (`primary`) + compartilhar (`sec`) | `GET /v1/me` |
| **F05** | `AccountLifecycleScreen` · `/conta/sair` | `TopBar` + sair (`primary`) · desativar (`ghost`) · excluir (`text`) + 1 `ConfirmSheet` por ação | `DELETE /v1/sessions/current` · `POST /v1/me/deactivate` · `DELETE /v1/me` |

\*Destino em outro EP (EP21 / EP05): linha desabilitada com meta “em breve”.

`BadgeCard` é da feature. Imagem gerada em canvas: carregar o avatar com `crossOrigin="anonymous"`. Compartilhar usa `navigator.share` com arquivo; se `canShare` for falso, esconder o botão.

### Textos de confirmação (F01 · F05)

| Ação | Corpo |
|------|-------|
| Sair | Ao tocar em entrar, você volta para esta mesma conta. |
| Desativar | Sua conta fica pausada. Para voltar, entre e reative. |
| Excluir | Não tem volta. Foto, nome e usuário são apagados. |
| Reativar | Sua conta está desativada. Quer reativar? |

## Sessão e shell

```text
SessionBootstrap
 ├─ saiu ou account_deactivated → F01 SessionScreen (sem shell)
 └─ com sessão → AppShell
     ├─ F01 /conta/sessao
     ├─ F02 /conta        (+ TabBar | Rail)
     ├─ F03 /conta/foto
     ├─ F04 /conta/cracha
     └─ F05 /conta/sair
```

| Peça | Responsabilidade |
|------|------------------|
| `SessionBootstrap` | Garante `clientUuid`; sem `signedOut`, `POST /sessions` (um por vez); em `401` renova e repete 1×; `403 account_deactivated` → F01 com reativar; reage a `signedOut`, inclusive de outra aba |
| `AppShell` | Layout e navegação; não faz auth |
| Entrar (F01) | Limpa `signedOut` só quando o usuário toca; reativar envia `reactivate: true`; cancelar mantém fora |
| Sair / desativar (F05) | **Só após `204`:** apaga JWT, grava `signedOut`, mantém `clientUuid`, limpa cache do Query |
| Excluir (F05) | Igual, e apaga também o `clientUuid` |

Sem atualização otimista em F05: se falhar, nada muda no aparelho.

## Estados de tela

| Tela | loading | vazio | erro (`error.code`) |
|------|---------|-------|---------------------|
| F01 | entrar `loading` | — | `rate_limited` · `validation_error` · `account_deactivated` → reativar |
| F02 | `Skeleton` | handle `null` → `@voce`; avatar `null` → placeholder | `Notice` + tentar de novo |
| F03 | botões `loading`; editor `disabled` | placeholder, sem remover | `validation_error` · `payload_too_large` · `unsupported_media_type`; mantém o arquivo escolhido |
| F04 | `Skeleton` | defaults do F02 | `Notice` + tentar de novo |
| F05 | `busy` na sheet | — | `errorCode` na sheet |

Em todas: UI ramifica em **`error.code`**; falha de rede e código desconhecido têm mensagem genérica; `unauthorized` é tratado pelo cliente HTTP. URL do avatar vale 1 h: em `onError`, refazer `GET /me`.

## Não copiar do protótipo hi-fi

| Tela | No protótipo | No EP01 |
|------|--------------|---------|
| F04 | QR e “mostre para entrar com sua conta” | Sem QR: nenhum contrato autentica por ele |
| F05 | “uma conta nova pode ser criada” ao sair | Sair mantém o `clientUuid` e a conta |
| F02 · F05 | linhas e e-mail de outros EPs | Só as cinco linhas do wireframe |

## Fora do EP01

Storybook · virtualização · campo de handle · login e-mail (EP21) · kits Material/shadcn sem tokens Clozzy.

## Rollback

`git revert` do commit desta revisão (volta ao inventário anterior).
