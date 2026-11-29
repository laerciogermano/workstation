# Design system — EP01 Conta simplificada (white label)

React. Telas, textos e visual: [protótipo hi-fi](../../../clozzy/docs/prototipo-hifi/README.md) ajustado pelas decisões do [plano do EP01](../../../clozzy/implementation-plan/EP-01-conta-simplificada.md#decisões).

```bash
cd clozzy/web && npm run ds   # catálogo: http://localhost:5173/design-system.html
```

## Marca (white label)

O padrão é [`src/brand.json`](../../../clozzy/web/src/brand.json); nenhum componente traz nome, logo, cor ou ícone fixos.

| Campo | O que muda | Sem valor |
|-------|------------|-----------|
| `name` | nome da plataforma (telas, título, arquivo do cartão) | — |
| `logo` · `symbol` (`dark`, `light`) | imagens em `public/brand/` ou `data:` | nome em texto · inicial |
| `colors.preto` · `colors["branco-preto"]` | `surface`, `surface-2`, `chip`, `line`, `muted`, `ink`, `title`, `accent`, `accent-ink`, `detail` (`#rrggbb`) | cor do token |
| `fonts` (`display`, `text`) · `customFonts` | Gabarito, Figtree, fontes do aparelho ou enviadas | Gabarito · Figtree |
| `iconSet` | `padrao` · `lucide` · `tabler` · `phosphor` | `padrao` |

**Editar:** no catálogo, **Personalizar marca** (campos à esquerda, prévia das telas à direita) → muda na hora (salva neste navegador) → **Exportar brand.json** → substituir `src/brand.json`. O favicon é `public/favicon.svg`.

Nova biblioteca de ícones: criar um arquivo em [`icons/`](../../../clozzy/web/src/shared/ui/icons/index.ts) com os nomes de `icons/types.ts` e registrar em `ICON_SETS`.

## Design system (`shared/ui`)

| Componente | Uso |
|------------|-----|
| `Screen` · `TopBar` · `Rail` | estrutura da tela · topo · menu lateral (≥ 768px) |
| `Button` · `ButtonRow` · `IconButton` | ações |
| `ListRow` · `OptionList` · `TextField` | lista · escolha única · campo |
| `Avatar` · `AvatarEditor` | foto (44 · 64 · 104 · 184) |
| `Lede` · `Hint` · `LoadingStatus` · `Skeleton` | texto e espera |
| `Notice` · `Toast` · `ConfirmSheet` | aviso · retorno · confirmação |
| `Brand` · `Icon` | seguem a marca |

Fundamentos em [`tokens.css`](../../../clozzy/web/src/shared/ui/tokens.css) (`--color-*`, `--type-*`, `--space-*`, `--radius-*`); tema em [`shared/theme`](../../../clozzy/web/src/shared/theme/theme.ts).

## Componentes de aplicação (`features/account/ui`)

| Tela | Componente | Peças |
|------|------------|-------|
| F01 | `EntryView` (abrindo · saiu · erro · reativar) | `AccountConfirm` |
| Início | `HomeView` | — |
| F02 | `SettingsView` | `ProfileCard` · `SettingsMenu` |
| F03 · F04 · F05 | `AvatarView` · `NameView` · `ThemeView` | — |
| F06 | `BadgeView` | `IdCard` · `QrCode` |
| F07 | `BadgeSignInView` | `ScanArea` · `AccountConfirm` |
| F08 | `SignOutView` | `AccountConfirm` |

`AccountLayout` monta menu e coluna; `LoadError` traduz `error.code`. Todos recebem dados por props.

## Fora deste corte

- O app ainda usa as telas antigas (com `features/account/legacy`). Ligar as `*View` à API, a câmera (`jsqr`) e o QR real (`qrcode-generator`) são as TSK-019…023.
- No catálogo o QR é de exemplo.

## Rollback

`git revert` dos commits do design system.
