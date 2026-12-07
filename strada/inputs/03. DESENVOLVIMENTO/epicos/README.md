# Épicos da Strada

Índice dos épicos do projeto. Ainda não há épicos: eles nascem do escopo, depois do documento de visão validado e priorizado pela Strada (ver a ordem da Discovery no [AGENTS.md](../../AGENTS.md#processo)).

## Convenção

```
epicos/
├── README.md                        # este índice
├── ordem-de-construcao.md           # ondas, caminho crítico e dependências
└── <slug-do-epico>/
    ├── README.md                    # índice do épico, estado das histórias, decisões e pendências
    ├── visao-de-produto.md          # linguagem de negócio
    ├── <slug-da-historia>.md        # história com critérios de aceite e cenários BDD
    ├── tarefas.md                   # tarefas de cada história e cobertura dos cenários
    └── prototypes/                  # capas e telas (<slug-da-historia>-<descricao>.<ext>)
```

- **Sem código de épico nem de história.** A referência é o número nativo da issue do GitHub, registrado no campo `issues:` do frontmatter quando o board existir. O título do documento é o título do cartão.
- Cada história cita os IDs do escopo que cobre (`RF`, `RNF`, `TEL`, `JRN`, `STP`, `INT`).
- **Uma história é valor verificável para uma pessoa, demonstrável sozinha e cabe numa sprint**, com 3 a 6 tarefas. Uma tarefa é trabalho de uma camada, de um dono, de 1 a 3 dias. Os cenários BDD são os casos de teste da história, agrupados em critérios de aceite no topo do arquivo.
- O `README.md` de cada épico tem a tabela de estado das histórias. Histórias fundidas ou canceladas mantêm a linha, com o motivo, e os IDs de cenário (`SC-NN`) não se renumeram.
- Estimativas, responsáveis e estado de execução ficam nas issues do GitHub Project, não aqui.

## Tabela de épicos

| Épico | Pasta | Histórias | Cenários | Tarefas | Issue | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — | Aguardando escopo |
