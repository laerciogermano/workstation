# AGENTS.md — Strada

Este arquivo orienta agentes de IA (Claude Code, Codex, Kiro) e pessoas que trabalham neste repositório.

## O que é este workspace

Repositório de **documentos** do projeto da Leany para a **Strada** (cliente). Não há código-fonte aqui: o código vive em repositórios próprios, a criar na organização `Leany-Lean-Ventures`. Aqui vivem os insumos do cliente, o escopo contratado, a discovery, os épicos, as histórias com cenários BDD, os protótipos e as apresentações.

- **Idioma de todos os artefatos: português do Brasil (pt-BR).** Inclui os documentos internos. A Strada é uma empresa brasileira (domínio `strada.log.br`).
- Datas em `AAAA-MM-DD` nos documentos internos; nos documentos que a Strada pede em outro formato (ex.: `dd/mm/aaaa` no checklist de fornecedores), use o formato pedido.
- Respeite a ortografia completa, com todos os acentos.

## Contexto do produto

**DocFlow**: digitalização e conferência automática dos documentos de finalização de frete na central de triagem da Strada em Rondonópolis (MT). A Strada é uma plataforma logística de modelo pré-pago que conecta embarcadores, transportadoras, motoristas, pedágios e postos; o motorista recebe o saldo do frete ao entregar, num posto credenciado, o lote de documentos (capa, recibo de quitação, ticket de pesagem, nota fiscal, CT-e, canhotos), que segue em malote para a central.

| Tema | Resumo (fonte: [kickoff de 2026-10-26](03.%20DESENVOLVIMENTO/inputs/2026-10-26-kickoff.md) e [levantamento de 2026-09-21](03.%20DESENVOLVIMENTO/inputs/2026-09-21-reuniao-de-levantamento-tecnico.md)) |
| --- | --- |
| Problema | ~20 mil documentos (~4 mil lotes) por dia conferidos a olho e digitados por 8 pessoas, sem registro; ~15 dias até pagar o posto; localização das caixas em planilha |
| Objetivo | 1) Velocidade; 2) confiabilidade da conferência. **Reduzir equipe não é objetivo** |
| Solução (MVP) | Depois do scanner da Strada, o DocFlow identifica o lote pelo código da capa, lê os documentos e faz as [conferências do procedimento da Strada](03.%20DESENVOLVIMENTO/inputs/2026-09-24-email-escopo-digitalizacao.md#regras-de-conferência), com gabarito do recibo, do Strada Pay e do sistema de log. O que bate vai ao back-office com dado e imagem; o que não bate vai à **tela de triagem**. O arquivo físico ganha índice (caixa e posição) |
| Princípios | O sistema nunca reprova sozinho: uma pessoa da Strada decide a divergência. Tudo fica registrado. Código, dados e ambiente na **conta de nuvem da Strada** desde a semana 1 |
| Integrações | Sistema de log (origem), back-office interno (destino), Strada Pay, scanners da central. Consulta da nota fiscal no governo: opção facultativa por cliente, citada no levantamento (fora do deck) |
| Fora do MVP | Envio pelo motorista, portal do contratante, leitura de manuscrito (próxima fase); captura no posto credenciado (fase seguinte, projeto próprio). Captura distribuída nunca é obrigatória |
| Prazos | Cronograma reprogramado em 2026-11-30 (início oficial nesse dia, a confirmar com a Strada): ida a Rondonópolis 2027-01-04 a 01-07 · requisitos validados 2027-01-08 · desenvolvimento 2027-01-11 a 02-12 · piloto sombra 2027-02-15 a 03-05 · **go-live 2027-03-08** · evolução contínua até 2027-09-07. O do kickoff (go-live 2027-02-01) foi substituído |
| Pessoas | Strada: Gerson Teixeira (CTO, patrocinador). Leany: Esdras Araujo (arquitetura, ponto focal), Amilton Brune (back-end), Carlos Machado (front-end), André Guzik (qualidade) |

**Ainda não há escopo formal no workspace** (a proposta de 2026-09-25 não está em `01. ESCOPO/`). Sem ele, não há IDs de requisito; o que o deck chama de «proposta» ou «a definir» não é decisão.

Também se sabe:

- A Strada atende a ISO/IEC 27001:2022 e as normas do Banco Central do Brasil (BCB), e avalia os fornecedores em segurança da informação e privacidade (LGPD) antes de contratar.
- A Leany precisa preencher e devolver o [checklist de avaliação de fornecedores](03.%20DESENVOLVIMENTO/inputs/2026-10-09-checklist-avaliacao-de-fornecedores.md), seguindo o [manual de preenchimento](03.%20DESENVOLVIMENTO/inputs/2026-10-09-manual-de-preenchimento-avaliacao-de-fornecedores.md). As respostas sobre arquitetura, hospedagem, dados, subcontratados e IA têm de ser coerentes com o que a solução vier a ser.

O estado vivo do projeto está em [03. DESENVOLVIMENTO/discovery/00-estado-do-projeto.md](03.%20DESENVOLVIMENTO/discovery/00-estado-do-projeto.md). **Comece sempre por aí.** Quando o escopo chegar, atualize a tabela acima com a fonte e a data.

**Dados pessoais nos insumos:** os anexos em `00. BRIEFING/2026-09-24-email-escopo-digitalizacao/` são documentos reais, com nome e CPF de motoristas. Não transcreva esses dados para nenhum arquivo; em protótipos, decks e testes use dados fictícios.

## Estrutura de pastas

A raiz segue a numeração do OneDrive. Só este `AGENTS.md`, o `CLAUDE.md` e o `PRODUCT.md` ficam fora das pastas numeradas, porque o Claude Code só os carrega a partir da raiz.

| Pasta | Conteúdo | Regra |
| --- | --- | --- |
| `00. Documentos Gerais/` | Documentos administrativos e de apoio: `Avaliação de Fornecedor/` (checklist de segurança e privacidade e manual de preenchimento) e `Identidade Leany/` (manual de identidade da Leany, referência dos decks) | **Originais só leitura.** Para preencher o checklist, trabalhe numa cópia; a Strada exige o `.xlsx` original sem alteração de estrutura. |
| `00. BRIEFING/` | Documentos recebidos do cliente sobre o produto, agrupados por envio em `aaaa-mm-dd-assunto/` (ex.: `2026-09-24-email-escopo-digitalizacao/`, com o e-mail, as regras de conferência e os exemplos de documentos) | **Só leitura.** Os originais não se alteram nem se renomeiam. |
| `01. ESCOPO/` | Escopo de projeto aprovado (DOCX e PDF) | **Só leitura.** É o que foi contratado. Mudança de escopo não se faz aqui. |
| `02. APRESENTAÇÕES/` | Uma pasta por reunião ou entrega, `aaaa-mm-dd-assunto/`: transcrição do levantamento (2026-09-21), deck de kickoff (2026-10-26, editável, com versões antigas em `_superseded/`), decks de validação com o e-mail e a ata, protótipo em arquivo único | Decks, e-mails e atas de validação usam linguagem de negócio, não técnica. A ata vai no corpo do e-mail, na pasta da reunião. |
| `03. DESENVOLVIMENTO/` | Pasta de trabalho, já no formato da wiki Leany | Aqui se escreve. É o que migra para `wiki/projetos/strada/`. |

Dentro de `03. DESENVOLVIMENTO/`:

| Pasta | Conteúdo |
| --- | --- |
| `README.md` | Entrada do projeto, no formato do inventário de projetos da wiki |
| `inputs/` | Versões em Markdown dos insumos (texto extraído). O original fica em `00`, `01` ou `02`. |
| `discovery/` | Estado do projeto, registro de decisões, rastreabilidade do escopo, divergências entre documentos, revisões e roteiro de aceite |
| `epicos/` | Uma pasta por épico, nomeada pelo slug do título, com visão de produto, histórias BDD e `prototypes/` |
| `design-system/` | Tokens, primitivas de layout e componentes em HTML/CSS. Os protótipos só usam o que está aqui |
| `arquitetura/` | Documentos técnicos: visão geral, modelo de dados, rotas e épicos técnicos. Só para a equipe que implementa, não para a Strada |
| `prototipo/` | Protótipo navegável de alta fidelidade, montado só com o design system |
| `ferramentas/` | Scripts de verificação (ex.: rastreabilidade do backlog) |

Crie `design-system/`, `arquitetura/`, `prototipo/`, `ferramentas/`, `refinamentos/` ou `apresentacoes/` quando houver conteúdo; **não crie pastas vazias**.

## Vocabulário de rastreabilidade

Quando o escopo existir, ele terá IDs estáveis. **Toda história e todo cenário citam os IDs que cobrem**, para que cada requisito tenha cobertura verificável e cada cenário volte ao escopo.

`PER` perfil · `JRN` jornada · `STP` passo de jornada · `RF` requisito funcional · `RNF` requisito não funcional · `TEL` tela · `INT` integração · `MIG` migração · `ASM` premissa · `Q` pergunta em aberto · `RISK` risco

Os critérios de aceite do escopo são a base dos cenários BDD. Não os reescreva com outro sentido: se um critério parecer errado ou incompleto, registre como pendência.

## A wiki Leany

A wiki é a fonte única da documentação operacional da Leany e o destino final dos artefatos maduros.

- **Clone compartilhado entre projetos:** `C:\Users\EsdrasAraujo\leany-wiki-pub\wiki`. Não faça outro clone da wiki dentro deste workspace. O clone pode estar em outro branch com trabalho em curso: **não mude de branch, não faça `pull` e não edite a partir daqui**.
- **Como consultar:** `git -C "<clone>" fetch origin` e depois `git -C "<clone>" show origin/main:<caminho>`. Se o clone não existir nesta máquina: `gh api repos/Leany-Lean-Ventures/wiki/contents/<caminho> -H "Accept: application/vnd.github.raw"`.
- **Leia antes de produzir:** `AGENTS.md` da wiki (convenções), `processo/fluxo-de-entrega.md`, `processo/board-padrao.md`, `processo/card-padrao.md` e `processo/esteira-de-desenvolvimento.md` (seção Discovery). Referências de formato: `projetos/in-creative/` (projeto mais recente, mesma estrutura deste workspace) e `projetos/pp-concursos/epicos/ep-02/`.
- **A Strada ainda não está no inventário** `projetos/readme.md` da wiki. A entrada é criada quando houver escopo, a partir do [README do projeto](03.%20DESENVOLVIMENTO/README.md).
- **Convenções da wiki que valem aqui** (em `03. DESENVOLVIMENTO/`):
  - nomes de arquivo em kebab-case, sem espaços e sem acentos;
  - a primeira linha é um único `# Título` e o primeiro parágrafo serve de resumo na pesquisa;
  - cada pasta tem um `README.md` como entrada;
  - imagens em `images/` e protótipos em `prototypes/`, dentro da pasta do documento, com caminho relativo;
  - arquivos binários grandes (PDF, PPTX, DOCX, XLSX, vídeo acima de 5 MB) não entram no Git: ficam no drive, com link no documento;
  - links entre documentos em Markdown relativo (nunca `[[wiki-links]]`); para issues e PR, a URL completa do GitHub;
  - frontmatter YAML opcional: `title`, `description`, `status` (`rascunho` | `vigente` | `obsoleto`), `owner`, `issues`;
  - diagramas em blocos ` ```mermaid `.
- **O que não vai na wiki:** tarefas, estado, responsáveis e estimativas (vivem nas issues do GitHub Project), nem segredos. **Não crie pastas `tasks/TSK-*`.**

## Processo

O processo vigente é o [fluxo de entrega](https://github.com/Leany-Lean-Ventures/wiki/blob/main/processo/fluxo-de-entrega.md): Backlog → To-do → In progress → Impediment → Homologação → Done, com o aceite do cliente em Homologação. A esteira de seis fases (Discovery, Refinamento, Desenvolvimento, Testes, Deploy, Manutenção) é material de apoio; onde divergir do fluxo de entrega, vale o fluxo.

Este workspace trabalha sobretudo a **Discovery**, que tem uma ordem que não se pula:

```
Insumos → Documento de Visão → Validação com o cliente (e priorização) → Cenários BDD → Protótipo de alta fidelidade → Validação com o PO → Validação de escopo → Versões
```

- Cenários BDD só depois de o Documento de Visão estar validado e priorizado pelo cliente. Protótipo só depois dos cenários.
- Não estime horas nem quebre em tarefas antes de a história estar pronta; a estimativa é do time, ao refinar o cartão.
- Aceite formal registrado = linha de base. Mudança depois do aceite é aumento de escopo, não "desalinhamento".

### Cartões no GitHub (para quando o board existir)

| Tipo | Título | Pai |
| --- | --- | --- |
| Épico | `[Épico] resultado de negócio` | — |
| História | `[História] pessoa consegue fazer algo` | Épico |
| Tarefa | `[Front]`, `[Back]`, `[Infra]`, `[Doc]` ou `[QA]` + verbo + objeto | História |
| Bug | `[Bug] o que falha, onde` | Épico ou história |

Prioridade P0 a P3, estimativa em horas, iteração `Sprint N` de 14 dias. **Não há código próprio de épico nem de história** (`EP-NN`, `US-NN`): o título do cartão é direto e curto, e a referência é o número nativo da issue do GitHub. Os arquivos neste repositório usam o slug do título e ligam à issue pelo campo `issues:` do frontmatter, que fica vazio até o board existir.

## Nomenclatura

| Artefato | Padrão |
| --- | --- |
| Pasta de épico | `epicos/<slug-do-epico>/` com `README.md` (índice e tabela de estado) |
| Documento de visão | `epicos/<slug-do-epico>/visao-de-produto.md` |
| História BDD | `epicos/<slug-do-epico>/<slug-da-historia>.md` |
| Tarefas do épico | `epicos/<slug-do-epico>/tarefas.md` |
| Título do documento | O título do cartão, sem prefixo de tipo e sem código. O `Funcionalidade:` do Gherkin usa o mesmo título |
| Cenário | ID estável `SC-NN`, único dentro da história (é interno à história, não é código de cartão) |
| Protótipos e capas | `prototypes/<slug-da-historia>-<descricao>.<ext>` |
| Insumo extraído | `inputs/<aaaa-mm-dd>-<assunto>.md` (a data é a do documento) |
| Pasta de reunião | `02. APRESENTAÇÕES/<aaaa-mm-dd>-<assunto>/` |

Mantêm-se os IDs **do escopo** (`PER`, `JRN`, `STP`, `RF`, `RNF`, `TEL`, `INT`, `MIG`, `ASM`, `Q`, `RISK`): não são códigos de cartão. Ligações entre histórias e épicos usam link relativo com o título.

**IDs de cenário não se renumeram.** Se uma história for cancelada ou unificada, a linha permanece na tabela de estado do épico com o motivo (`🔀 Unificada`, `🚫 Cancelada`).

### Anatomia de uma história BDD

Seções, nesta ordem: capa (imagem) → cabeçalho (Épico, Prioridade global, Tipo) → História (Como / quero / para) → Contexto → **Rastreabilidade** (IDs `PER`, `JRN`, `RF`, `RNF`, `TEL`, `INT` cobertos) → Critérios de aceite → Cenários BDD → Fluxo de navegação → Lista de telas → Conteúdo de cada tela → Estados e interações → Regras de negócio e integração → Evidências visuais → Definition of Done → Protótipos.

Regras dos cenários:

- Gherkin com `# language: pt` (`Funcionalidade`, `Cenário`, `Dado`, `Quando`, `Então`), cada cenário com uma etiqueta (`@login`, `@filtro`, `@erro`…).
- **Um cenário = uma mudança de estado.** Quem depende de um estado já descrito **liga** ao cenário (`Dado SC-01 (menu aberto)`), não o reescreve.
- Cobrir o caminho feliz, os casos adjacentes, os limites e o **caminho triste**: lista vazia, integração indisponível, campo obrigatório em falta, entrada inválida, falha de carregamento, permissão negada.
- Cada tela (`TEL`) cobre os estados que o escopo listar (Loading, Empty, Error…).
- Estados, acessibilidade e segurança fazem parte da definição de pronto, não de uma história à parte.
- **Uma história é valor verificável para uma pessoa, demonstrável sozinha e cabe numa sprint**, com 3 a 6 tarefas; uma tarefa é trabalho de uma camada, de um dono, de 1 a 3 dias.

### Precedência quando dois documentos se contradizem

Vale, nesta ordem: 1) as «Decisões tomadas» do `README.md` do épico (e o registro de decisões), 2) a história, 3) a arquitetura, 4) o design system, 5) o protótipo. A camada de baixo corrige-se para acompanhar a de cima. O escopo contratado continua acima de tudo: uma decisão que pareça contradizê-lo é possível mudança de escopo e se registra, não se aplica.

## Regras de conteúdo

- **Documento de visão é linguagem de negócio.** Sem stack, sem endpoint, sem nome de tabela. Persona, bullets do que a funcionalidade faz, capa e a seção "O que não está neste incremento" com o motivo de cada exclusão.
- **Nunca invente** datas, estimativas, decisões do cliente ou estados. Se não está escrito num insumo, registre como pendência com o dono da resposta (Strada ou Leany).
- **Pedido fora do escopo** não entra nas histórias por omissão. Registre-o em `discovery/divergencias-escopo.md` como possível mudança de escopo, com a fonte e quem decide.
- **Toda exclusão de escopo tem motivo registrado.**
- Ao alterar o escopo de uma história, propague: tabela de estado em `epicos/<slug-do-epico>/README.md`, documento de visão, rastreabilidade do escopo e os decks de validação.
- Antes de commitar ou migrar, confirme que os arquivos linkados existem.

## Segurança da informação e privacidade

A Strada é regulada (ISO/IEC 27001:2022, BCB, LGPD) e avalia o fornecedor por checklist. Isso vale para todo o trabalho neste workspace:

- **Nunca grave** senhas, chaves de API, tokens, endereços internos de rede nem dados pessoais reais em nenhum arquivo deste repositório, nem nas respostas do checklist.
- Decisões de arquitetura, hospedagem (país e região dos dados), subcontratados, uso de IA e retenção de dados têm de ser **coerentes com as respostas do checklist de fornecedores**. Se uma decisão mudar algo já respondido, registre no estado do projeto: a Strada exige ser comunicada.
- Respostas do checklist descrevem o que a Leany pratica **hoje**. Não responda «Sim» por intenção; controle em implantação é «Parcialmente», com prazo.

## Extração de insumos

Não há `pandoc`, `python-docx` nem `markitdown`. Disponíveis: `pymupdf` (`import pymupdf`), `python-pptx`, `openpyxl`; DOCX lê-se com `zipfile` e `word/document.xml`.

O terminal usa cp1252 e quebra com `UnicodeEncodeError`; nomes de arquivo com acento também chegam corrompidos ao Python pela linha de comando. **Grave sempre em arquivo UTF-8** (ou use `sys.stdout.reconfigure(encoding="utf-8")`) e leia o arquivo; para nomes com acento, entre na pasta e use `glob`. Rode o Python com `-I`. Os nomes de arquivo das pastas numeradas têm espaços e acentos: coloque os caminhos entre aspas.

Cada insumo extraído vai para `03. DESENVOLVIMENTO/inputs/` com título, resumo e link para o original, e ganha uma linha no [índice dos insumos](03.%20DESENVOLVIMENTO/inputs/README.md). Vídeo, `.zip` e imagens não se extraem; referencia-se o caminho.
