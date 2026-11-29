# Clozzy — Requisitos negociais e técnicos · EP01 Conta simplificada

## 1. Controle

- Data base: 2026-11-29.
- Escopo: somente o EP01 (F01–F08), web e API.
- Fontes: [hi-fi](../../../clozzy/docs/prototipo-hifi/README.md), [wireframe](../../../clozzy/docs/wireframes/completo.html), [plano EP01](../../../clozzy/implementation-plan/EP-01-conta-simplificada.md), [endpoints](../../../clozzy/docs/backend/endpoints-conta-simplificada.md), [modelagem](../../../clozzy/docs/backend/modelagem-conta-simplificada.md) e pedidos de ajuste.
- Em conflito, o pedido mais recente vale.
- Telas, textos e visual: siga o hi-fi.
- Comportamento: siga os contratos da API. As decisões do plano prevalecem.

## 2. Objetivo

- A pessoa entra sem cadastro e já tem uma conta.
- A pessoa edita nome, foto e tema.
- A pessoa usa um crachá para entrar em outro aparelho.
- A pessoa pode sair, desativar ou excluir a conta.

## 3. Regras de negócio

- **RN-01** A pessoa usa o produto sem cadastro formal.
- **RN-02** O primeiro acesso do aparelho cria uma conta automática.
- **RN-03** O mesmo aparelho volta para a mesma conta.
- **RN-04** A entrada é direta, como no OmeTV. Os termos de uso limitam o produto a maiores de 18 anos.
- **RN-05** O crachá dá acesso à conta. Quem tem o crachá entra.
- **RN-06** Excluir a conta apaga nome, foto e vínculo com o aparelho. O crachá deixa de funcionar.

## 4. Requisitos funcionais

### 4.1 Navegação

- **RF-01** Depois da entrada, abra o Random Call. No EP01, use uma tela provisória.
- **RF-02** O menu tem somente Random Call e Configurações.
- **RF-03** Celular: não mostre o menu em Configurações. Mostre a seta de voltar.
- **RF-04** Desktop: mostre o menu lateral.
- **RF-05** Esconda as funções de épicos posteriores.

### 4.2 F01 — Entrada

- Abra a sessão sem toque.
- Mostre o símbolo e “Você já está dentro.”.
- Conta nova: espere 1,8 s ou um toque. Conta existente: siga direto.
- Depois de sair: mostre **Entrar** e **Entrar com crachá**.
- Conta desativada: pergunte se a pessoa quer reativar.

### 4.3 F02 — Configurações

- Mostre foto e nome. Não mostre `@`.
- Sem nome, mostre “Sem nome”.
- O nome é um campo com aparência de texto. Salve ao sair do campo ou com Enter.
- A foto não tem anel de stories.
- Um toque na foto abre F03.

### 4.4 F03 — Foto de perfil

- Envie uma foto da galeria ou da câmera.
- Permita remover a foto.

### 4.5 F04 — Alterar nome

- Limite o nome a 30 caracteres.
- Remova os espaços nas pontas. Nome vazio volta a “Sem nome”.
- Salve com o botão e volte.

### 4.6 F05 — Tema

- Ofereça Escuro e Claro.
- Aplique na hora e salve no aparelho.
- Aplique o tema antes de desenhar a tela.

### 4.7 F06 — Cartão de autenticação

- Mostre foto, identificação, situação da conta e QR.
- O QR contém somente o código.
- Permita somente baixar o cartão.
- Avise a pessoa para não compartilhar o cartão.

### 4.8 F07 — Entrar com crachá

- Leia o QR com a câmera ou aceite o código digitado.
- Aceite o código sem hífen e em minúsculas.
- Sem câmera, abra o campo de código.
- O aparelho passa a abrir a conta do crachá. A conta anterior não é apagada.
- Código inválido: mostre o erro.

### 4.9 F08 — Sair

- **Sair:** encerre a sessão sem pedir confirmação. Mantenha a conta do aparelho.
- **Desativar:** peça confirmação. Permita reativar na próxima entrada.
- **Excluir:** peça confirmação. A próxima entrada cria uma conta nova.
- Não prometa aviso por e-mail.
- Aplique a saída em todas as abas abertas.

## 5. Interface e marca

- **RM-01** Escreva “o Clozzy”, no masculino.
- **RM-02** Temas: Preto (padrão) e Branco preto.
- **RM-03** Use preto `#000`, branco, rosa `#E0005A` e cinzas neutros.
- **RM-04** Use as fontes Gabarito (título e botão) e Figtree (texto).
- **RM-05** Não use degradê. O arco do símbolo tem uma cor.
- **RM-06** Cada tela trata carregamento, vazio e erro.

## 6. Requisitos técnicos

### 6.1 Arquitetura

- **RT-01** Web: SPA com React 19, Vite 6, TypeScript, React Router 7 e TanStack Query.
- **RT-02** API: Node.js 22, NestJS 11, monólito modular e REST `/v1`.
- **RT-03** Dados: PostgreSQL 16 (schema `clozzy`) e TypeORM com migrations.
- **RT-04** Foto: armazenamento privado compatível com S3 (MinIO no lab) e URL assinada de 1 h.
- **RT-05** Dependência em uma só direção: Sessions, Accounts, Media e Storage. Sessions e Accounts usam Auth.

### 6.2 Dados

- **RT-10** Tabelas: `accounts`, `sessions` e `media_assets`.
- **RT-11** `accounts` guarda a versão e o hash do código do crachá.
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
- A API informa o erro por `error.code`.

### 6.4 Segurança

- **RT-20** Identifique o aparelho por UUID v4 aleatório. Guarde no servidor só o hash SHA-256.
- **RT-21** Use JWT Bearer com validade de 30 dias. Sessão revogada não autentica.
- **RT-22** Web: guarde o UUID no `localStorage` e o token no `sessionStorage`.
- **RT-23** O código do crachá tem 80 bits e vale como senha. Guarde no banco só o hash.
- **RT-24** Não coloque UUID, token ou código em URL ou log.
- **RT-25** Limite por IP, por minuto: 10 aberturas de sessão e 5 entradas por crachá.
- **RT-26** Foto: JPEG, PNG ou WebP, até 5 MiB. Remova EXIF e salve WebP 512×512.
- **RT-27** Libere CORS somente para a origem web.
- **RT-28** Use segredos diferentes para token e crachá, com 32 bytes ou mais, fora do Git.

## 7. Critério de pronto

- F01–F08 funcionam na web com a API real, no celular e no desktop, nos dois temas.
- As telas seguem o hi-fi do EP01, salvo as decisões do plano.
- `typecheck`, `lint`, testes, build, BDD e Playwright passam no CI, sem simulação da API.
- A documentação de backend e de componentes está atualizada.

## 8. Fora do EP01

- Random Call (EP02).
- Notificações (EP05), compartilhar (EP15) e stories (EP17).
- E-mail, senha, termos e `@handle` (EP21).
- Troca do código do crachá.
- Redis, filas, app nativo e PWA.
- Publicação em servidor.

## 9. Riscos antes de abrir ao público

- Não há tela para gerar um novo crachá.
- Sem crachá, a perda do UUID não tem recuperação até o EP21.
- O prazo de retenção de IP e dados do aparelho precisa de aprovação do jurídico.
- A publicação exige HTTPS. A câmera só funciona com HTTPS ou localhost.

## 10. Decisões abertas

- Identificação: a visão cita fingerprint; o EP01 usa UUID.
- Cidade em Configurações: o hi-fi mostra; o plano exclui por falta de fonte do dado.
- Identificação no cartão: Configurações não mostra `@`; o cartão mostra `@voce`.

## 11. Estado atual

- Design system React: pronto.
- API: sessão, conta, foto e ciclo de vida prontos.
- Faltam na API: nome (TSK-017) e crachá (TSK-018).
- Web: usa o desenho antigo com API simulada. Faltam TSK-019 a TSK-023.
- Integração e CI: faltam (TSK-016).
