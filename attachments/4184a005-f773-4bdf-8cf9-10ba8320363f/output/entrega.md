# Entrega — plano de implementação front + backend (EP01)

**Card:** 4184a005-f773-4bdf-8cf9-10ba8320363f  
**Canônico:** [`clozzy/implementation-plan/EP-01-conta-simplificada.md`](../../../clozzy/implementation-plan/EP-01-conta-simplificada.md)

## Essencial

- Plano único F01–F05: arquitetura · como utilizar · árvore · decisões D1–D15 · classes · sequências · BDDs · riscos · critério de pronto
- Alinhamento: sem ciclo entre módulos da API; ordem do backend 005 → 006 → 008 → 007; CORS, MinIO e ambiente definidos
- Tasks: 002…009 ajustadas e [010…016](../../../clozzy/tasks/TSK-001-conta-simplificada/README.md) criadas (front, e2e e CI)
- [Gantt](../../../clozzy/7.tasks.md): caminho crítico 320 min · esforço 525 min

## Verificado

- 5 diagramas Mermaid passam no parser; links relativos dos arquivos alterados conferidos
- Imagem MinIO fixada sobe em arm64 e o CORS libera só a origem configurada
- Plano não executado: a API ainda não existe

## Anexos

`plano-implementacao.md` · `7.tasks.md` · este `entrega.md`
