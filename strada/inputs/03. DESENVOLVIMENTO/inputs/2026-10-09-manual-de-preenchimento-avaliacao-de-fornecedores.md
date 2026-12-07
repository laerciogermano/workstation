# Manual de preenchimento do checklist de avaliação de fornecedores (Strada)

Manual da área de Segurança da Informação da Strada para o fornecedor preencher o checklist de Segurança da Informação e Privacidade (versão 2): quem preenche, o que não se pode alterar na planilha, como redigir cada resposta e o que conferir antes do envio. Versão 01, emitido em 2026-10-09, classificação «Público».

**Original:** `00. Documentos Gerais/Avaliação de Fornecedor/Manual_Preenchimento_Checklist_Avaliacao_Fornecedores_Strada.pdf` (9 páginas). As perguntas estão no [checklist extraído](2026-10-09-checklist-avaliacao-de-fornecedores.md).

## Identificação

| Campo | Valor |
| --- | --- |
| Checklist de referência | Avaliação de Fornecedores em Segurança da Informação e Privacidade, versão 2 |
| Público-alvo | Fornecedores e parceiros avaliados pela Strada |
| Área responsável | Segurança da Informação, Strada |
| Canal | segurancadainformacao@strada.log.br |
| Referências da Strada | ISO/IEC 27001:2022 e normas do Banco Central do Brasil (BCB) |

As respostas devem refletir as práticas **adotadas hoje** pelo fornecedor, não intenções futuras nem modelos de mercado.

## Antes de começar

- **Um único responsável** consolida as respostas, consultando Tecnologia, Segurança, Jurídico/DPO, RH e Infraestrutura.
- As respostas são de responsabilidade do fornecedor: precisas, verdadeiras e completas.
- Usar a **planilha original** (.xlsx, versão 2). Não criar cópia em outro formato, não reescrever perguntas.
- **Não alterar a estrutura:** não inserir, excluir, ocultar ou mesclar linhas, colunas ou abas; não renomear abas; não mudar o texto nem os IDs.
- Não proteger o arquivo com senha (combinar antes com a Strada se precisar).
- **Não colar** senhas, chaves de API, endereços internos, diagramas detalhados, relatórios completos nem dados pessoais reais. Descrever o controle e informar que a evidência está disponível mediante solicitação.

## Estrutura da planilha

| Aba | Finalidade | O que preencher |
| --- | --- | --- |
| Introdução | Apresenta a avaliação e o canal com a Strada | Nada |
| Avaliação Segurança | Bloco IDENTIFICAÇÃO (IDs 1 a 8) e 13 seções com 84 perguntas (IDs 9 a 92) | RESPOSTA DA CONTRATADA (obrigatória em todas as linhas) e EVIDÊNCIA (quando aplicável) |
| Avaliação Privacidade | 18 perguntas sobre tratamento de dados pessoais | RESPOSTA (lista suspensa), OBSERVAÇÕES (texto livre) e os campos finais de responsável, cargo e data |

## Bloco IDENTIFICAÇÃO (IDs 1 a 8)

| ID | Campo | Como preencher |
| --- | --- | --- |
| 1 | Razão social | Exatamente como no CNPJ |
| 2 | Nome fantasia | Nome de mercado |
| 3 | CNPJ | Formato 00.000.000/0000-00 |
| 4 | Objetivo da contratação | O que é o serviço, para quem e quais dados ou sistemas da Strada envolve. Sem texto comercial genérico |
| 5 | Responsável pelo preenchimento | Nome completo de quem consolidou |
| 6 | E-mail do responsável | Corporativo e monitorado |
| 7 | Cargo do responsável | Cargo atual |
| 8 | Data de preenchimento | dd/mm/aaaa |

## Como redigir as respostas

Estrutura: **posicionamento + detalhe + evidência**.

- Começar com «Sim», «Não», «Parcialmente» ou «Não se aplica».
- Responder **todas as partes** da pergunta (ex.: «Há testes de backup? Se sim, qual a frequência?»).
- «Favor Detalhar» exige: como funciona, quem é responsável, qual ferramenta, com que frequência.
- Ser específico e mensurável: números, prazos, periodicidades, ferramentas, versões. Evitar «periodicamente», «quando necessário», «conforme as boas práticas».
- Controle em implantação = «Parcialmente» ou «Em implantação», com prazo. Nunca «Sim» para o que não opera.
- «Não» é válido: descrever medida compensatória ou plano com data.
- «Não se aplica» exige justificativa. Perguntas condicionais (IDs 15, 28, 53, 54, 76, 86, 87 e 90): se a condição não existe, «Não se aplica» com motivo.
- Um a três parágrafos curtos por resposta. Documentos vão na coluna EVIDÊNCIA, não colados na célula.
- Coerência entre seções e entre abas (backup, MFA, nuvem, subcontratados, país dos dados, retenção).

### Coluna EVIDÊNCIA

- Nome, código, versão e validade (ex.: «Política de Segurança da Informação, POL-001, v3, aprovada em 03/2026»).
- Certificações e auditorias: escopo, certificador e validade; se em andamento, etapa e previsão.
- Documentos confidenciais (pentest, diagramas): «Disponível mediante solicitação e acordo de confidencialidade».
- Anexos pedidos vão no mesmo e-mail, nomeados com o ID (ex.: `ID82_Relatorio_Executivo_Pentest.pdf`).
- A evidência não substitui a resposta.

## Guia por seção

| Seção | IDs | O que a Strada quer ver |
| --- | --- | --- |
| Governança | 9 a 15 | Área ou responsável formal, programa vigente, periodicidade da avaliação de riscos, métricas, certificações e auditorias com validade, reporte à alta direção, seguro cibernético |
| Políticas e Normas | 16 a 19 | Nome, código e versão das políticas e normas; como e com que frequência são comunicadas |
| Compliance com Requisitos Legais | 20 e 21 | Violações reportáveis nos últimos 7 anos; preservação de registros para uso forense |
| Conscientização | 22 a 27 | Verificação de antecedentes, treinamentos obrigatórios e periodicidade, campanhas de phishing, canal de reporte |
| Segurança Física | 28 a 31 | Servidores físicos com dados da Strada, controle de acesso, controles ambientais; se for datacenter ou nuvem, o provedor e as certificações |
| Plano de Continuidade de Negócios | 32 a 41 | RTO e RPO numéricos, frequência de backup e de testes de restauração, DR, documentação dos testes, disponibilidade **medida** no último mês (não só o SLA) |
| Segurança de Rede e Registros (Logs) | 42 a 55 | Firewall, antivírus, EDR, IDS/IPS, DLP, SIEM, dispositivos pessoais, segregação e multitenancy, retenção de logs, monitoramento; IDs 53 a 55: integração com a Strada (canal, protocolo, autenticação, criptografia em trânsito) |
| Gestão de Acessos | 56 a 66 | Menor privilégio, RBAC, SSO ou Azure AD, revisão de acessos privilegiados, segregação de funções, MFA, política de senhas, cofre de credenciais, prazo de revogação no desligamento |
| Operações de Segurança | 67 a 77 | Antimalware, gestão de mudanças, versões de TLS, certificados, criptografia em repouso, em trânsito e de backups, nuvem, país dos dados, mascaramento em teste |
| Gestão de Vulnerabilidades | 78 a 82 | Processo formal, frequência de scans, prazos de correção por severidade, patches, pentest (quem, frequência, data do último) |
| Gestão de Incidentes | 83 e 84 | Etapas do plano, papéis, prazo em horas para comunicar a Strada (praticado e contratual) |
| Subcontratação | 85 a 88 | Subcontratados e subprocessadores (nome e função), cláusulas de segurança, avaliação periódica, dados da Strada que acessam |
| Gestão de IA | 89 a 92 | Uso de IA generativa, guardrails, uso de dados da Strada para treino, provedores de IA. Sem IA: «Não» no 89 e «Não se aplica» nos demais |

## Aba «Avaliação Privacidade»

- **RESPOSTA:** sempre pela lista suspensa; nunca digitar nem colar.
- **OBSERVAÇÕES:** obrigatória quando a pergunta pede ou quando a opção remete ao texto ao lado; recomendada nos demais casos.
- **Campos finais:** responsável, cargo e data.
- Sem dados pessoais no serviço: «NÃO» na primeira pergunta, com justificativa, e as demais com «NÃO» ou a opção mais adequada.

| Linha | Pergunta (resumo) | Opções | Observações |
| --- | --- | --- | --- |
| 7 | Envolve dados pessoais? | SIM / NÃO | Tipo de tratamento |
| 8 | Quais dados pessoais? | Texto livre | Obrigatório: dados, de quem e finalidade |
| 9 | Dados sensíveis? | SIM / conforme ao lado / NÃO | Quais (art. 5º, II, da LGPD) |
| 10 | Dados financeiros? | SIM / conforme ao lado / NÃO | Quais |
| 11 | Dados de menores? | SIM / conforme ao lado / NÃO | Quais e em que contexto |
| 12 | Volume | < 100 / 101 a 1.000 / 1.001 a 5.000 / 5.001 a 10.000 / 10.001 ou mais / Não sei responder | Base da estimativa |
| 13 | Brasil ou transferência internacional? | SIM / NÃO / país ao lado | País, região da nuvem, dados, finalidade, salvaguardas |
| 14 | Recebe dados de terceiros? | SIM / NÃO | Origem e uso |
| 15 | Compartilha com parceiros ou fornecedores? | SIM / NÃO | Subprocessadores, dados, finalidade |
| 16 | Uso para outros fins? | SIM / NÃO | Finalidades adicionais |
| 17 | Eliminação após a finalidade? | SIM / NÃO | Prazo e método; retenção legal |
| 18 | Período determinado? | SIM / conforme ao lado / Indefinido | Período; justificar «Indefinido» |
| 19 | Controle de acesso? | SIM / NÃO | Perfis, menor privilégio, MFA, registro |
| 20 | DPO nomeado? | SIM / NÃO | Nome e contato |
| 21 | Treinamento em privacidade? | SIM / NÃO | Periodicidade e público |
| 22 | Política interna de privacidade? | SIM / NÃO | Nome, versão, última revisão |
| 23 | Aviso externo de privacidade? | SIM / NÃO | URL completa |
| 24 | Procedimento para direitos dos titulares? | SIM / NÃO | Etapas, canal, responsáveis, prazo |

## Exemplos do manual (resposta adequada)

| ID | Insuficiente | Adequada |
| --- | --- | --- |
| 33, RTO e RPO | «Sim, temos definidos.» | «Sim. RTO de 4 horas e RPO de 1 hora para o serviço prestado à Strada, definidos no PCN (versão 2026) e validados nos testes de recuperação semestrais.» |
| 61, MFA privilegiado | «Utilizamos autenticação forte.» | «Sim. MFA obrigatório para todas as contas administrativas, via aplicativo autenticador. O cadastro de contas privilegiadas sem MFA é bloqueado pelo sistema.» |
| 66, MFA de usuários | «Disponível.» | «Parcialmente. O MFA está disponível como funcionalidade opcional, ativada por cliente. Para a Strada, será habilitado como obrigatório na implantação.» |
| 76, país dos dados | «Nuvem.» | «Os dados ficam em datacenter no Brasil (São Paulo). Cópias de backup são replicadas na região da nuvem em Virgínia (EUA), criptografadas com AES-256.» |
| 82, pentest | «Fazemos testes regularmente.» | «Sim. Pentest externo anual por consultoria independente, o último concluído em 05/2026. Relatório executivo disponível mediante solicitação e acordo de confidencialidade.» |
| 84, comunicação de incidente | «Comunicamos o mais rápido possível.» | «Até 24 horas após a confirmação de incidente que afete dados ou serviços da Strada, por e-mail ao contato de segurança e telefone, conforme o plano de resposta a incidentes (v2).» |
| 85, subcontratação | «Não relevante.» | «Sim. Utilizamos o provedor de nuvem X (hospedagem do banco de dados) e a empresa Y (suporte nível 2). Ambos possuem contrato com cláusulas de segurança e confidencialidade.» |

Os exemplos são ilustrativos; o manual pede que não sejam copiados.

## Erros mais comuns

- Linhas em branco ou respostas «OK», «N/A», «ver política».
- «Sim» sem dizer como, com que frequência ou com qual ferramenta.
- Responder só parte da pergunta.
- Informar o SLA contratual em vez do valor medido.
- Responder pela política do grupo ou do provedor de nuvem sem separar o que é do próprio fornecedor.
- Alterar a estrutura da planilha.
- Digitar a resposta na aba Privacidade em vez de usar a lista.
- Respostas conflitantes entre as abas.
- Colar documentos confidenciais ou dados pessoais reais.
- Omitir o país ou a região de armazenamento quando há nuvem ou subcontratados.

## Lista de verificação final

- IDENTIFICAÇÃO completa e CNPJ correto.
- IDs 9 a 92 respondidos, sem linhas em branco.
- Cada resposta começa com o posicionamento e traz o detalhe pedido.
- «Não» e «Não se aplica» com justificativa.
- RTO, RPO, prazos, periodicidades e retenção com números e unidades.
- EVIDÊNCIA com código, versão e validade.
- Aba Privacidade respondida pela lista, com as OBSERVAÇÕES obrigatórias.
- DPO (nome e contato) e link da política de privacidade informados.
- Responsável, cargo e data nas duas abas.
- Abas coerentes entre si.
- Nenhuma informação sigilosa na planilha.
- Estrutura intacta, formato .xlsx.

## Envio e contato

- Enviar o .xlsx preenchido e os anexos para segurancadainformacao@strada.log.br.
- Nome sugerido: `Avaliacao_de_Fornecedores_Strada_NomeDaEmpresa.xlsx`.
- Dúvidas vão ao mesmo canal, antes do envio, citando o ID da pergunta.
- Depois do envio, a Strada pode pedir esclarecimentos, evidências e um plano de ação com responsáveis e prazos.
- Mudanças posteriores (nova certificação, novo subcontratado, novo local de armazenamento) devem ser comunicadas.

## Perguntas frequentes (resumo)

- Nenhuma pergunta fica em branco.
- Controle inexistente: «Não» ou «Parcialmente», com plano e data.
- Link ou documento não substituem a resposta; vão na EVIDÊNCIA.
- Questionários padrão (CAIQ, SIG) servem de base, adaptados ao serviço prestado à Strada.
- Várias pessoas podem preencher, com um único responsável que consolida.
- Devolução só no .xlsx original, não em PDF nem planilha online.
- EVIDÊNCIA não é obrigatória, mas é fortemente recomendada.
