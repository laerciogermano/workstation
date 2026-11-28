# Clozzy — Wireframes

**Por quê:** estrutura visual das telas antes de componentes e protótipo.  
**Fonte:** [visão](../../README.md) · [telas](../screens.md).

| Arquivo | Papel |
|---------|--------|
| [`completo.html`](completo.html) | Mobile (telefone) · por **feature** · filtro por persona |
| [`web/completo.html`](web/completo.html) | Web (desktop / navegador) · mesmas seções × personas |
| [`index.html`](index.html) | Índice das features |

## Uso

Marque personas (Viewer, Assinante, Flertador, Influencer, Vendedor, Agente, Afiliado, Comum) para mostrar só as telas daquelas personas.

## Rollback

```bash
git checkout -- clozzy/docs/wireframes clozzy/docs/README.md
```

## Numeração

- **EP** = prefixo no título da seção (`EP01 · …`)
- **F** = prefixo no título da tela (`F01` no badge + nome)
- Sem índice/TOC com links no topo do documento

Landing removida do wireframe.

## Ordem

`EP01` Conta → … → `EP34` Limitar por região. Contagens: **34 EP + Publicar foto · 173 F**.

- **Publicar foto** (antes de Random Like): F63–F66.
- **Feed (EP16):** ver + interações + **Publicar vídeo** F170–F173 (separado da foto).

- **Lives (EP33):** presença contínua (ex-MMTV) — grade, assistir, perfil do host, iniciar, no ar, fim. Separado de **Random Video Chat (EP02)** (tela = chamada; pular / stop / denunciar; vídeo+msgs; stream efêmero; sem “entrar”).
- **Limitar por região (EP34):** detectar país · bloqueio · feed filtrado · config do criador · close/oferta.
- **Clozzy Link:** página de links (Linktree) — cadastrar, ordenar, compartilhar.

Rollback: `git checkout -- clozzy/docs/wireframes` (inclui `web/`).
