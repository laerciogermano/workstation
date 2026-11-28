# Entrega — Definir componentes (revisão)

**Card:** b6c05419-a1d7-4616-ba3d-ed9a1fd154c2  
**Canônico:** [`clozzy/docs/components.md`](../../../clozzy/docs/components.md)

## Correções

| Antes | Depois |
|-------|--------|
| `AvatarEditor` devolvia só URL; a tela não recebia o arquivo | `File` + validação de tipo e 5 MiB |
| "optimistic sair" | Estado local só muda após `204`; limpa cache |
| F01 mostrava `Account.id` mesmo sem sessão | Estados ativa e saiu |
| `account_deactivated` sem tratamento no bootstrap | Leva ao F01 com reativar |
| Menu em todas as telas | Só no F02 |
| `danger` / `color.danger` | `primary · sec · ghost · text`; tokens da marca |
| Sem rotas, voltar e erro | Rotas, `TopBar`, `Notice`, textos de confirmação |

## Pendente no scaffold (`clozzy/web`, card Setup da aplicacao)

- `Button`: trocar `danger` por `sec` / `text`
- `SessionBootstrap`: `account_deactivated` só oferece "tentar de novo"; falta reativar
- `tokens.css`: remover `--color-danger`; avatar 44 · 64 · 104 · 184

## Rollback

`git revert` do commit desta revisão.
