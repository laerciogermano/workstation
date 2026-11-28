# Clozzy — Documentação

**Por quê:** índice e ponto de entrada dos artefatos derivados da visão.  
**Importante:** mostra a ordem da esteira e evita abrir um documento fora de contexto.  
**No fluxo:** [`visão`](../README.md) → **este índice** → funcionalidades → histórias → BDD → telas → componentes → protótipo.

Derivados do [documento de visão](../README.md).  
Regras para a IA na esteira: [`../config/config-ia.md`](../config/config-ia.md).  
Timeline de prompts: [`../prompts/timeline.md`](../prompts/timeline.md).  
Marca / benchmarking: [`../marca/README.md`](../marca/README.md) · [concorrentes](../marca/benchmarking-concorrentes/README.md).

| Artefato | Arquivo | Papel no fluxo | Status |
|----------|---------|----------------|--------|
| Tecnologia backend | [`backend/tecnologia.md`](backend/tecnologia.md) | Stack API (NestJS · PG · TypeORM) — EP01 Conta | Pronto |
| Tecnologia frontend | [`frontend/tecnologia.md`](frontend/tecnologia.md) | Stack FE (React 19 · Vite · Router · Query) — EP01 Conta | Pronto |
| Boas práticas setup frontend | [`frontend/boas-praticas-setup.md`](frontend/boas-praticas-setup.md) | Mercado vs scaffold (React · auth cliente · features) — EP01 Conta | Pronto |
| Boas práticas frontend | [`frontend/boas-praticas-tendencias.md`](frontend/boas-praticas-tendencias.md) | Tendências 2025–26 + implicações p/ stack Conta | Pronto |
| Componentes arquiteturais (backend) | [`backend/componentes-arquiteturais.md`](backend/componentes-arquiteturais.md) | C4 L1–L3 + módulos Nest — EP01 Conta | Pronto |
| Diagramas de sequência (backend) | [`backend/diagramas-sequencia-conta-simplificada.md`](backend/diagramas-sequencia-conta-simplificada.md) | Sequências Mermaid F01–F05 + Guard JWT | Pronto |
| Funcionalidades | [`functionalities.md`](functionalities.md) | Capacidades de cada seção e página em bullets | Pronto (v1) |
| Épicos | [`epics.md`](epics.md) | Blocos de valor em bullets (visão atual: rede primeiro) | Proposto (alinhado à visão; functionalities a alinhar) |
| Histórias de usuário | `user-stories.md` | O *quê* desejado pelo usuário (Como… quero… para…) | A produzir |
| Cenários BDD | `bdd.md` | Critérios de aceite por história (Dado / Quando / Então) | A produzir |
| Telas | [`screens.md`](screens.md) | Tela → funcionalidades (objetivo) | Pronto (v1; `functionalities.md` ainda legado) |
| Modelagem Conta (EP01) | [`backend/modelagem-conta-simplificada.md`](backend/modelagem-conta-simplificada.md) | Schema PG: accounts / sessions / media_assets (F01–F05) | Pronto |
| Endpoints Conta (EP01) | [`backend/endpoints-conta-simplificada.md`](backend/endpoints-conta-simplificada.md) | REST `/v1` + contratos F01–F05 | Pronto |
| Plano de implementação EP01 | [`../implementation-plan/EP-01-conta-simplificada.md`](../implementation-plan/EP-01-conta-simplificada.md) | Passos TSK-002…009 · Como utilizar · árvore · BDDs | Pronto |
| Gantt tasks backend | [`../7.tasks.md`](../7.tasks.md) · [`../tasks/`](../tasks/README.md) | Ordem de execução EP01 | Pronto |
| Plano de implementação EP01 | [`../implementation-plan/EP-01-conta-simplificada.md`](../implementation-plan/EP-01-conta-simplificada.md) | Passos TSK-002…009 · Como utilizar · árvore · BDDs | Pronto |
| Gantt tasks backend | [`../7.tasks.md`](../7.tasks.md) · [`../tasks/`](../tasks/README.md) | Ordem de execução EP01 | Pronto |
| Boas práticas componentes (FE) | [`frontend/boas-praticas-componentes.md`](frontend/boas-praticas-componentes.md) | Mercado vs inventário UI — EP01 Conta | Pronto |
| Wireframes | [`wireframes/`](wireframes/README.md) · [`completo.html`](wireframes/completo.html) · [`web/`](wireframes/web/README.md) | Mobile + web na mesma página · foto antes de Random Like · vídeo no Feed · EP33 Lives · EP34 região · EP35 Assistente IA | Pronto (v8 · 35 EP + Publicar foto · 179 F) |
| Screens BDD | `screens-bdd.md` | Mesmos critérios, agrupados por tela | A produzir |
| Componentes | `components.md` | Inventário de UI para implementar | A produzir |
| Protótipo | [`prototype.html`](prototype.html) | Validação visual/interativa do que foi especificado | Pronto (v1, a partir de `functionalities.md` + [manual de uso da marca](../marca/uso-da-marca/README.md)) |
| Site público | [`site/`](site/README.md) · https://clozzy.laerciogermano.com/ · [`deploy/`](../deploy/README.md) | Home (logo + links) · protótipo · manual da marca | Pronto |
| Protótipo hi-fi | [`prototipo-hifi/`](prototipo-hifi/README.md) | Mobile + web na mesma página (seletor Ambos · Mobile · Web), identidade final 1.0, galeria + navegável | Pronto (172 telas, 5 temas) |
| Protótipo v2 | [`prototipo-v2/`](prototipo-v2/README.md) · https://clozzy.laerciogermano.com/prototipo/ | Todas as funcionalidades na identidade mais recente (verde · letras redondas), 7 temas, padrão Fitness/RoleGo | Pronto (40 telas, 6 fluxos, P01–P15 + pós-v1) |
| Manual da marca | [`../marca/identidade-verde-letras-redondas/`](../marca/identidade-verde-letras-redondas/README.md) · https://clozzy.laerciogermano.com/marca/ | Identidade atual (estrela macia · verde · letras redondas), HTML + PDF | Pronto |
| Protótipo mobile | [`prototipo-mobile/`](prototipo-mobile/index.html) · [PDF](prototipo-mobile/prototipo-mobile-clozzy.pdf) | Telas do app para fã e criador, galeria por fluxo + modo navegável | Pronto (44 telas, 6 temas; feed, stories e chat marcados pós-v1) |

## Próximos passos

→ realinhar [`functionalities.md`](functionalities.md) ao mapa de [`screens.md`](screens.md) → componentes / histórias a partir de [`wireframes/`](wireframes/README.md) e [`epics.md`](epics.md)
