# Clozzy — Wireframes

**Por quê:** estrutura visual das telas antes de componentes e protótipo.  
**Fonte:** [visão](../../README.md) · [telas](../screens.md).

| Arquivo | Papel |
|---------|--------|
| [`completo.html`](completo.html) | Por **feature** · checkbox de persona filtra o que aparece |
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

`EP01` Age gate → `EP02` Conta → `EP03` Shorts públicos → … · Perfil antes de Explorar
- **Conta simplificada (EP02):** UUID + hub + crachá + sair. **Completar cadastro (EP03):** completar dados, e-mail/senha, termos, quero vender.
- **Clozzy Link:** página de links (Linktree) — cadastrar, ordenar, compartilhar.
