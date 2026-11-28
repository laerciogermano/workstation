# 042 — Publicar foto e Random Like antes de Perfil

- **Data:** 2026-11-28
- **Projeto:** Clozzy

## Prompt original

```text
Publicar foto
Galeria/câmera · editar · legenda · revisar · antes de Random Like

Navegar →
F63
Foto · 1 escolher
F64
Foto · 2 editar
F65
Foto · 3 legenda
F66
Foto · 4 revisar
04
Random Like
Roleta de foto · parear · aceitar/pular

Navegar →
F17
Random Like


F18
Match / aceitar
F19
Denunciar
05
Notificações
Inbox · push · preferências por tipo · sem preço/mídia na prévia

 deve ficar antes de perfil
```

## Interpretação

Mover os blocos Publicar foto e Random Like para logo antes de Perfil (EP15), mantendo os códigos. Notificações, que só aparece pelo título no trecho, ficou onde estava.

## Feito

- `docs/wireframes/completo.html` e `index.html` — nova ordem das seções
- `docs/prototipo-hifi/js/meta.js` — mesma ordem na galeria e na navegação
