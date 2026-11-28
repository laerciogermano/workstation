# Clozzy — apresentação

**URL:** https://clozzy.laerciogermano.com/apresentacao/  
**Por quê:** visão + wireframe + protótipo hi-fi numa página.  
**Deploy:** [`../../deploy/README.md`](../../deploy/README.md)

| Bloco | Origem |
|-------|--------|
| Visão | [`../../README.md`](../../README.md) → `_visao.html` embutido |
| Wireframe | iframe → [`../wireframes/completo.html`](../wireframes/README.md) |
| Protótipo | iframe → [`../prototipo-hifi/`](../prototipo-hifi/README.md) |

## Regenerar visão

```bash
# editar clozzy/README.md e re-rodar o conversor / republicar
```

## Rollback

Remover `/apresentacao/` do `publicar.sh` e republicar; ou `rm -rf /opt/clozzy/apresentacao` no Contabo.
