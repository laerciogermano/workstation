# Clozzy — Requisitos negociais e técnicos · EP01 Conta simplificada

## 1. Controle

- Data base: 2026-11-29.
- Escopo: somente o EP01 (F01–F08), web e API.
- Fontes: [hi-fi](prototipo-hifi/README.md), [wireframe](wireframes/completo.html), [plano EP01](../implementation-plan/EP-01-conta-simplificada.md), [endpoints](backend/endpoints-conta-simplificada.md), [modelagem](backend/modelagem-conta-simplificada.md) e pedidos de ajuste.
- Em conflito, o pedido mais recente vale.
- Telas, textos e visual: siga o hi-fi, salvo os conflitos da seção 11.
- Comportamento: siga os contratos e as decisões do plano.
- Stack, dados e código: siga o plano. Ele prevalece sobre `docs/backend/` e `docs/frontend/`.
- **(plano)** marca um requisito do plano que o hi-fi não desenha ou mostra de outra forma.

## 2. Objetivo

- A pessoa entra sem cadastro e já tem uma conta.
- A pessoa edita nome, foto e tema.
- A pessoa usa um crachá para entrar em outro aparelho.
- A pessoa pode sair, desativar ou excluir a conta.

## 3. Regras de negócio

- **RN-01** A pessoa usa o produto sem cadastro formal.
- **RN-02** O primeiro acesso do aparelho cria uma conta automática.
- **RN-03** O mesmo aparelho volta para a mesma conta.
- **RN-04** O crachá dá acesso à conta. Quem tem o crachá entra.
- **RN-05** Excluir a conta apaga nome, foto e vínculo com o aparelho. O crachá deixa de funcionar.

## 4. Requisitos funcionais

### 4.1 Navegação

- **RF-01** Depois da entrada, abra o Random Call. No EP01, use uma tela provisória **(plano)**.
- **RF-02** O menu tem somente Random Call e Configurações.
- **RF-03** Desktop: mostre o menu lateral, com o logo, somente em F02.
- **RF-04** Celular: não mostre menu. F02 tem a seta de voltar ao Random Call.
- **RF-05** F03 a F08 têm título e seta de voltar.
- **RF-06** Não mostre itens de outros épicos: Notificações, Completar cadastro, Compartilhar e anel de stories.

### 4.2 F01 — Entrada

- Mostre o símbolo e o título “Você já está dentro.”.
- Texto: “Sua conta nasce neste aparelho, sem cadastro.”.
- Mostre o indicador de carga com “Abrindo o Random Call…”.
- Siga sem toque. Um toque na tela adianta.
- Conta nova: siga após 1,8 s. Conta existente: siga direto **(plano)**.
- Depois de sair: mostre **Entrar** e **Entrar com crachá** **(plano)**.
- Conta desativada: pergunte se a pessoa quer reativar **(plano)**.

### 4.3 F02 — Configurações

- Título: “Configurações”.
- Cartão do topo: foto, nome e cidade em selo. Veja C-02.
- Não mostre `@`.
- O nome é um campo com aparência de texto. Sem nome, mostre “Sem nome”.
- Limite o campo a 30 caracteres.
- Salve ao sair do campo ou com Enter **(plano)**.
- A foto não tem anel de stories.
- Um toque na foto abre F03.
- Lista, nesta ordem: Alterar nome, Foto de perfil, Tema, Cartão de autenticação e Sair.

### 4.4 F03 — Foto de perfil

- Título: “Foto de perfil”.
- Mostre a foto atual em círculo grande.
- Texto: “É ela que aparece para quem você puxa assunto.”.
- Botões: **Galeria** e **Câmera**.
- Grave a foto somente com **Salvar foto**. Mostre “Foto atualizada”.
- **Remover foto** apaga a foto. Mostre “Foto removida”.

### 4.5 F04 — Alterar nome

- Título: “Alterar nome”. Campo: “Nome”, com “Sem nome” como exemplo.
- Texto: “É o nome que aparece para quem você puxa assunto. Sem um nome, fica “Sem nome”.”.
- Limite o nome a 30 caracteres.
- Remova os espaços nas pontas. Nome vazio volta a “Sem nome” **(plano)**.
- **Salvar nome** grava, mostra “Nome atualizado” e volta a F02.

### 4.6 F05 — Tema

- Título: “Tema”.
- Opções: **Escuro** (“padrão”) e **Claro** (“fundo branco”). Marque a opção em uso.
- Texto: “Vale neste aparelho. A chamada fica sempre escura.”.
- Aplique na hora, mostre “Tema aplicado” e salve no aparelho.
- Aplique o tema antes de desenhar a tela **(plano)**.

### 4.7 F06 — Cartão de autenticação

- Título: “Cartão de autenticação”.
- Cartão, nesta ordem: logo, foto, `@voce`, “conta ativa · `<8 caracteres>`”, QR e “mostre para entrar com sua conta”.
- Os 8 caracteres são o fim do identificador da conta **(plano)**.
- O QR contém somente o código **(plano)**.
- **Baixar cartão** é a única ação. Mostre “Cartão salvo nas fotos”.

### 4.8 F07 — Entrar com crachá

- Título: “Entrar com crachá”.
- Área de leitura: “aponte para o QR do crachá”.
- Texto: “a sessão fica vinculada ao uuid desta conta”.
- Botões: **Usar câmera** e **Digitar código**.
- A entrada para F07 é a tela de quem saiu **(plano)**.
- Aceite o código sem hífen e em minúsculas **(plano)**.
- Sem câmera, abra o campo de código **(plano)**.
- O aparelho passa a abrir a conta do crachá. A conta anterior não é apagada **(plano)**.
- Código inválido: mostre o erro **(plano)**.

### 4.9 F08 — Sair

- Título: “Sair”. Pergunta: “Vai sair deste aparelho?”.
- Texto: “Ao tocar em entrar, você volta para esta mesma conta.” **(plano)**. Veja C-01.
- Botões, nesta ordem: **Sair deste aparelho** (principal), **Desativar conta** (contorno) e **Excluir conta** (texto).
- Mensagens: “Você saiu”, “Conta desativada” e “Pedido de exclusão enviado”.
- **Sair:** aja direto. Mantenha a conta do aparelho **(plano)**.
- **Desativar:** peça confirmação. Permita reativar na próxima entrada **(plano)**.
- **Excluir:** peça confirmação. A próxima entrada cria uma conta nova **(plano)**.
- Aplique a saída em todas as abas abertas **(plano)**.

## 5. Interface e marca

- **RM-01** Escreva “o Clozzy”, no masculino.
- **RM-02** Temas: Preto (padrão, “Escuro”) e Branco preto (“Claro”).
- **RM-03** Escuro: fundo preto e botão principal branco. Claro: fundo branco e botão principal preto.
- **RM-04** Use preto `#000`, branco, rosa `#E0005A` e cinzas neutros. O rosa fica só em detalhe.
- **RM-05** Símbolo em F01: no escuro, arco rosa e estrela branca; no claro, arco preto e estrela rosa.
- **RM-06** Claro, desktop: o ícone do item selecionado no menu é rosa.
- **RM-07** Use as fontes Gabarito (título e botão) e Figtree (texto).
- **RM-08** Não use degradê. O arco do símbolo tem uma cor.
- **RM-09** Celular: F03, F04 e F06 a F08 têm as ações principais na base da tela.
- **RM-10** Desktop: F03 a F08 usam uma coluna central, sem menu.
- **RM-11** Cada tela trata carregamento, vazio e erro **(plano)**.

## 6. Requisitos técnicos

### 6.1 Arquitetura

- **RT-01** Web: SPA com React 19, Vite 8, TypeScript 6, React Router 8 e TanStack Query 5.
- **RT-02** API: Node.js 26, NestJS 12 em ESM, monólito modular e REST `/v1`.
- **RT-03** Dados: PostgreSQL 18 (schema `clozzy`) e TypeORM 1 com migrations.
- **RT-04** Foto: armazenamento privado compatível com S3 e URL assinada de 1 h. O produto do lab está aberto (D4).
- **RT-05** Dependência em uma só direção: Sessions, Accounts, Media e Storage. Sessions e Accounts usam Auth.
- **RT-06** Web e API usam a mesma origem.

### 6.2 Dados

- **RT-10** Tabelas: `accounts`, `sessions` e `media_assets`.
- **RT-11** `accounts` guarda a versão e o hash do código do crachá.
- **RT-14** `sessions` guarda o identificador do aparelho e o vencimento. O banco não guarda JWT.
- **RT-12** A API expõe somente identificadores UUID.
- **RT-13** Situações da conta: `active`, `deactivated` e `deleted`.

### 6.3 API

- `POST /v1/sessions`: entra pelo aparelho e reativa a conta.
- `POST /v1/sessions/badge`: entra com o crachá.
- `DELETE /v1/sessions/current`: sai.
- `GET /v1/me`: lê a conta.
- `PATCH /v1/me`: altera o nome.
- `POST /v1/me/avatar` e `DELETE /v1/me/avatar`: grava e remove a foto.
- `GET /v1/me/badge`: entrega o código do crachá, sem cache.
- `POST /v1/me/deactivate`: desativa a conta.
- `DELETE /v1/me`: exclui a conta.
- `GET /health/live` e `GET /health/ready`: saúde da API.
- Entrada e saída JSON não têm envelope: o corpo é o payload da rota.
- O erro usa a RFC 9457, com `code`. `title` em inglês.
- Nenhum `GET` muda dados.

### 6.4 Segurança

- **RT-20** Identifique o aparelho por um JWT de aparelho, com validade de 400 dias.
- **RT-21** Use sessão por JWT de acesso, com validade de 15 min, no cabeçalho `Authorization: Bearer`. A sessão do servidor vale 30 dias e pode ser revogada.
- **RT-22** Web: guarde o token de acesso só em memória. No armazenamento, guarde só o token do aparelho, o marcador de saída e o tema. Não use cookie.
- **RT-23** O código do crachá tem 80 bits e vale como senha. Guarde no banco só o hash.
- **RT-24** Não coloque token ou código em URL ou log.
- **RT-25** Limite por IP, por minuto: 100 no geral, 10 aberturas de sessão e 5 entradas por crachá.
- **RT-26** Foto: JPEG, PNG ou WebP, até 5 MiB. Remova EXIF e salve WebP 512×512.
- **RT-27** Assine o JWT com HS256. Confira assinatura, algoritmo, vencimento e tipo.
- **RT-28** O segredo do crachá e o segredo do JWT têm 32 bytes ou mais, são diferentes e ficam fora do Git.

### 6.5 Qualidade

- **RT-30** Atenda WCAG 2.2 nível AA.
- **RT-31** Meta no percentil 75: LCP até 2,5 s, INP até 200 ms e CLS até 0,1.
- **RT-32** Siga as [boas práticas](../implementation-plan/EP-01-conta-simplificada.md#boas-práticas) do plano.

## 7. Critério de pronto

- F01–F08 funcionam na web com a API real, no celular e no desktop, nos dois temas.
- As telas seguem o hi-fi do EP01, salvo os conflitos resolvidos e as decisões do plano.
- `typecheck`, `lint`, testes, build, BDD e Playwright passam no CI, sem simulação da API.
- No armazenamento do navegador, a única credencial é o token do aparelho.
- O plano do EP01 está atualizado.

## 8. Fora do EP01

- Random Call (EP02).
- Notificações (EP05), compartilhar (EP15) e stories (EP17).
- E-mail, senha, termos e `@handle` (EP21).
- Troca do código do crachá.
- Redis, filas, app nativo e PWA.
- Publicação em servidor.

## 9. Riscos antes de abrir ao público

- Não há tela para gerar um novo crachá.
- Sem crachá, a perda do token do aparelho não tem recuperação até o EP21.
- O token do aparelho vence após 400 dias sem uso.
- Safari apaga o armazenamento gravado por script após 7 dias de uso sem interação com o site.
- XSS pode ler o token do aparelho. Mantenha CSP e nenhum script de terceiro.
- O prazo de retenção de IP e dados do aparelho precisa de aprovação do jurídico.
- A publicação exige HTTPS. A câmera só funciona com HTTPS ou localhost.

## 10. Falta desenhar no hi-fi

- Tela de quem saiu, com **Entrar** e **Entrar com crachá**. Hoje nenhuma tela leva a F07.
- Campo para digitar o código do crachá.
- Erros: código inválido, câmera negada e arquivo de foto recusado.
- Pergunta para reativar a conta.
- Confirmação de desativar e de excluir.
- Carregamento, erro e conta sem foto.
- Aviso para não compartilhar o cartão.

## 11. Conflitos e decisões abertas

- **C-01** F08 no hi-fi: “Sem e-mail vinculado, uma conta nova pode ser criada na próxima abertura.” e “Vincule um e-mail antes e não perca nada.”. O e-mail é do EP21 e sair mantém a conta. Troque os textos no hi-fi.
- **C-02** Cidade em F02: o hi-fi mostra “Curitiba”; o plano exclui por falta de fonte do dado.
- **C-03** F02 não mostra `@`; o cartão em F06 mostra `@voce`, e o `@handle` é do EP21.
- **C-04** F06 usa “Cartão de autenticação”; F07 usa “crachá”. Defina um só nome.
- **C-05** F07 mostra “uuid”, um termo técnico. A frase também não diz que o aparelho muda de conta.
- **C-06** F01 anuncia o Random Call; no EP01 a tela de destino é provisória.
- **C-07** Identificação: a visão cita fingerprint; o EP01 usa um JWT de aparelho.
- **C-08** Armazenamento S3 do lab: escolha o substituto do MinIO.

## 12. Estado atual

- Design system React: pronto.
- API: sessão, conta, foto e ciclo de vida prontos no padrão antigo.
- Faltam na API: migrar a base (A1 a A3), nome (TSK-017) e crachá (TSK-018).
- Web: usa o desenho antigo com API simulada. Faltam TSK-019 a TSK-023.
- Integração e CI: faltam (TSK-016).
