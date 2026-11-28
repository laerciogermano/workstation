# Entrega — Definir componentes arquiteturais

**Card:** 54630cfa-25dc-4bc6-813a-a06473c3dcb8  
**Canônico:** [`clozzy/docs/backend/componentes-arquiteturais.md`](../../../clozzy/docs/backend/componentes-arquiteturais.md)

## Essencial

- C4 L1 (contexto) · L2 (api / PG / object storage) · L3 (Sessions, Accounts, Media, Auth, Storage, Common)
- Árvore Nest alvo `api/src/{auth,sessions,accounts,media,storage,common,database}`
- Fluxos F01 / F03 / F05 (sequência + tabela)
- Fronteiras: Controller → Service → TypeORM/StoragePort; sem fila neste EP

## Rollback

Remover o doc canônico + este anexo + linhas nos READMEs.
