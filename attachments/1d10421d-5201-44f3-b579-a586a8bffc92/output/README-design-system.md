# Clozzy — design system (EP01 Conta simplificada)

Componentes React do [protótipo hi-fi](../../../clozzy/docs/prototipo-hifi/README.md), telas F01–F08, temas Escuro e Claro.

```bash
cd clozzy/web && npm run ds   # catálogo: http://localhost:5173/design-system.html
```

## Fundamentos

| Item | Onde | Regra |
|------|------|-------|
| Cor | `--color-*` em `tokens.css` | `data-tema="preto"` (padrão) ou `"claro"`; sem cor solta no componente |
| Texto | `--type-*` | Gabarito (títulos, botões) · Figtree (texto) |
| Espaço e raio | `--space-1…6` · `--radius-sm…xl, pill` | — |
| Ícones | `Icon name="…"` | 24 × 24, traço 1,8 |
| Tema | `useTheme()` | vale na hora e fica salvo (`clozzy.tema`) |

## Componentes

| Componente | Uso | Tela |
|------------|-----|------|
| `Screen` | topo · corpo · ações (`dock`) · menu (`nav`) | todas |
| `TopBar` | voltar + título; sem voltar, título grande | F02–F08 |
| `Button` · `ButtonRow` | `primary` · `sec` · `ghost` · `text`; `icon`, `loading` | F03–F08 |
| `IconButton` | ação só com ícone (`label` obrigatório), `dot` | F02–F08 |
| `BrandSymbol` · `BrandLogo` | marca conforme o tema | F01, F06, menu |
| `Lede` | título grande + apoio | F01, F08 |
| `LoadingStatus` | giro + texto | F01 |
| `ProfileCard` · `LocationTag` | foto, nome editável, cidade | F02 |
| `ListRow` | linha com ícone, apoio e destino | F02, F08 |
| `Avatar` · `AvatarEditor` | `sm 44` · `md 64` · `lg 104` · `xl 184`; `ring` (Stories) | F02, F03, F06 |
| `TextField` | campo com rótulo | F04 |
| `OptionList` | escolha única em linhas | F05 |
| `Hint` · `Notice` | apoio solto · aviso (`info`, `error`) | F03–F08 |
| `IdCard` · `QrCode` | cartão de autenticação (QR só ilustrativo) | F06 |
| `ScanArea` | área de leitura | F07 |
| `Toast` | confirmação curta | ações |
| `TabBar` · `Rail` | menu embaixo (até 899px) · lateral | F02 |
| `ConfirmSheet` · `Skeleton` · `UuidLabel` · `Text` | do app; sem equivalente no hi-fi | — |

Regras: toque ≥ 44px; nome acessível em todo controle; estado de produto fica fora de `shared/ui`.

## Fora

- Barra de status, moldura do aparelho e do navegador: são da apresentação do protótipo.
- As telas do app herdam o visual, mas não mudaram de texto nem de fluxo (ver [`components.md`](../../../clozzy/docs/components.md)). O hi-fi diz “Configurações” e tem F04, F05 e F07, que o app ainda não tem.

## Rollback

`git revert` do commit do design system.
