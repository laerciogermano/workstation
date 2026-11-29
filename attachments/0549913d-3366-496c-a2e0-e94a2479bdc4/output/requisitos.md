# Clozzy — Requisitos negociais e técnicos

## 1. Controle

- Data base: 2026-11-29.
- Fontes: [visão](../../../clozzy/README.md), [wireframe](../../../clozzy/docs/wireframes/completo.html), [hi-fi](../../../clozzy/docs/prototipo-hifi/README.md), [plano EP01](../../../clozzy/implementation-plan/EP-01-conta-simplificada.md), [plano EP02](../../../clozzy/implementation-plan/EP-02-random-call.md), [marca](../../../clozzy/marca/identidade-final/BRAND.md), cards e pedidos de ajuste.
- Em conflito, o pedido mais recente vale.
- Telas, textos e visual: siga o hi-fi.
- Comportamento: siga o plano de implementação e os contratos da API.
- Prioridade dos épicos: siga a numeração do wireframe. [`epics.md`](../../../clozzy/docs/epics.md) usa a numeração antiga.

## 2. Produto

- **RN-01** O Clozzy é uma rede social para conhecer pessoas desconhecidas.
- **RN-02** Uma conta dá três usos: rede social, relacionamento e conteúdo exclusivo (close).
- **RN-03** O encontro social é o motivo de entrada.
- **RN-04** A venda de conteúdo exclusivo é a fonte de receita. Ela fica discreta e no privado.
- **RN-05** A conta não obriga a pessoa a conversar ou a vender.

## 3. Usuários

- **Viewer:** assiste de graça. Pode virar Assinante.
- **Influencer:** quer atenção e público. Pode virar Vendedor.
- **Flertador:** quer conversar e conhecer pessoas.
- **Assinante / Cliente:** paga o close.
- **Vendedor:** publica, define preço e recebe.
- **Agente de marketing:** traz pessoas novas.
- **Afiliado:** indica um cliente. Se o cliente comprar, o afiliado recebe uma porcentagem da venda. A indicação é rastreada.

## 4. Regras de negócio

### 4.1 Acesso

- **RN-10** A pessoa usa o produto sem cadastro formal.
- **RN-11** O aparelho recebe uma conta automática no primeiro acesso.
- **RN-12** O cadastro é progressivo. O histórico continua na mesma conta.
- **RN-13** A entrada é direta, como no OmeTV. Os termos de uso limitam o produto a maiores de 18 anos.

### 4.2 Área pública e discrição

- **RN-20** A área pública não mostra conteúdo +18.
- **RN-21** Loja, home, anúncio, feed e post da marca não mostram preço nem Pix.
- **RN-22** O perfil público mostra “Entrar no close”. O preço aparece um toque depois.
- **RN-23** Preço e oferta aparecem no chat, no close, na biblioteca e na área do criador.
- **RN-24** A prévia não entrega o conteúdo pago.
- **RN-25** A notificação não mostra preço nem mídia.
- **RN-26** A pessoa sabe o que pode ver e sob qual regra.

### 4.3 Relação e venda

- **RN-30** Perfil público: seguir é direto. Perfil privado: seguir exige aceite.
- **RN-31** Mensagem de desconhecido exige aceite.
- **RN-32** O criador define valor, período e benefícios do close. Ele pode pausar o close.
- **RN-33** O pagamento confirmado libera o acesso automaticamente. Pix é o primeiro meio.
- **RN-34** A transferência envia valor entre contas. Ela não é presente nem mimo.
- **RN-35** Toda denúncia gera um caso com responsável, prazo e resultado.

## 5. Requisitos funcionais

### 5.1 Navegação

- **RF-01** O app abre no Random Call.
- **RF-02** Os épicos são acumulativos. Cada épico mantém o menu e as funções anteriores.
- **RF-03** Esconda os itens de épicos posteriores.
- **RF-04** Menu do EP01: Random Call e Configurações.
- **RF-05** Exceção: o EP02 mostra o menu completo na web. O item não entregue informa onde continua.
- **RF-06** Do EP05 em diante, o menu tem Notificações.

### 5.2 EP01 — Conta simplificada

- **F01 Entrada:** abra a sessão sem toque. Mostre “Você já está dentro.” e siga para o Random Call.
- **F02 Configurações:** mostre foto e nome. Não mostre `@`. Sem nome, mostre “Sem nome”.
- **F03 Foto:** envie por galeria ou câmera. Permita remover.
- **F04 Nome:** edite até 30 caracteres. Nome vazio volta a “Sem nome”.
- **F05 Tema:** escolha Escuro ou Claro. Aplique na hora e salve no aparelho.
- **F06 Cartão de autenticação:** mostre o QR. Permita somente baixar.
- **F07 Entrar com crachá:** leia o QR ou digite o código.
- **F08 Sair:** permita sair, desativar e excluir. Desativar e excluir pedem confirmação.
- Sair mantém a conta do aparelho. Desativar permite reativar. Excluir cria conta nova na próxima entrada.

### 5.3 EP02 — Random Call

- Peça câmera e microfone sobre a tela de chamada. Use fundo preto e sem boas-vindas.
- Sem permissão, não entre na fila.
- Antes do pareamento, mostre “Aguardando” e “ninguém ainda”.
- Pareie duas pessoas ao acaso em vídeo e áudio.
- Mostre foto, nome, cidade e tempo da chamada.
- Celular: use tela inteira. Minha câmera é uma janela que pode ser arrastada na tela.
- Celular: coluna à direita com Configurações, desligar, pular, câmera, mudo e Denunciar.
- Celular: minhas mensagens ficam brancas e à direita.
- Celular: a chamada usa fundo preto nos dois temas.
- Web: use três áreas (menu, vídeo e chat), com os botões Pular, Stop e Denunciar.
- O chat é só texto, tem até 500 caracteres e não é salvo.
- Desligar mantém a tela. O botão vira verde para voltar.
- Denunciar encerra a chamada. As duas pessoas não são pareadas de novo.
- Não inclua Seguir (EP15), áudio no chat (EP08), emoji (EP09) nem foto no chat (EP06).
- Não grave a chamada. A denúncia pode anexar uma captura do vídeo da outra pessoa.

### 5.4 Épicos seguintes (ordem de entrega)

- **EP03** Direct: lista, conversa e solicitação.
- **EP05** Notificações.
- **EP06–EP10** Direct: foto, vídeo, áudio, emoji e figuras.
- **EP12, EP13** Videochamada e chamada de áudio, com consentimento.
- **EP11** Mensagem temporária.
- **EP14** Bate-papo, grupos e salas.
- **Publicar foto** (sem código EP).
- **EP04** Random Like.
- **EP15–EP18** Perfil, Feed, Stories e Destaques.
- **EP19, EP20** Shorts públicos e Explorar.
- **EP21** Completar cadastro: e-mail, senha, termos e “quero vender”.
- **EP22–EP24** Close friends, Checkout e Lista de transmissão.
- **EP25, EP26** Ajuda / legal e Denunciar / bloquear.
- **EP27–EP31** Studio, Link, Gamificação, Afiliados e Campanhas.
- **EP32** Verificação de idade 18+.
- **EP33–EP36** Lives, Limite por região, Assistente IA e Transferência.

## 6. Marca, interface e comunicação

- **RM-01** Escreva “o Clozzy”, no masculino.
- **RM-02** Cores: preto `#000`, branco, rosa `#E0005A`, roxo `#7C48C4` (criador) e verde `#69C353` (só close, em detalhe).
- **RM-03** Fontes: Gabarito (título e botão) e Figtree (texto).
- **RM-04** Não misture o símbolo com o “c” da palavra. O arco tem uma cor.
- **RM-05** Não use degradê, creme, texto rosa no preto, preto no rosa, nem rosa com roxo.
- **RM-06** Temas do produto: Preto (padrão) e Branco preto.
- **RM-07** Fotos: criadores jovens, sempre maiores de 18, sem tom sensual.
- **RM-08** Fotos do Pexels são só para uso interno.
- **RM-09** Mensagem de lançamento: fomos os primeiros e o Clozzy chega em breve.
- **RM-10** Não diga “voltamos”, não cite erro ou pausa e não trate o Pix como novidade.

## 7. Requisitos técnicos

### 7.1 Arquitetura

- **RT-01** Web: SPA com React 19, Vite 6, TypeScript, React Router 7 e TanStack Query.
- **RT-02** API: Node.js 22, NestJS 11, monólito modular e REST `/v1`.
- **RT-03** Dados: PostgreSQL 16 (schema `clozzy`) e TypeORM com migrations.
- **RT-04** Mídia: armazenamento privado compatível com S3 (MinIO no lab) e URL assinada de 1 h.
- **RT-05** App nativo fica fora da v1.

### 7.2 Conta e segurança

- **RT-10** Identifique o aparelho por UUID v4 aleatório. Guarde no servidor só o hash SHA-256.
- **RT-11** Use JWT Bearer com validade de 30 dias. Sessão revogada não autentica.
- **RT-12** O código do crachá vale como senha: 80 bits e só o hash no banco.
- **RT-13** Não coloque UUID, token ou código em URL ou log.
- **RT-14** Limite por IP, por minuto: 10 aberturas de sessão e 5 entradas por crachá.
- **RT-15** Avatar: JPEG, PNG ou WebP, até 5 MiB. Remova EXIF e salve WebP 512×512.
- **RT-16** A API informa o erro por `error.code`.

### 7.3 Chamada em tempo real

- **RT-20** Vídeo e áudio: WebRTC P2P, com STUN e TURN Cloudflare.
- **RT-21** Sinalização: Socket.IO com JWT.
- **RT-22** Fila em memória. Use Redis só com duas ou mais instâncias.
- **RT-23** Chat por RTCDataChannel. O servidor não recebe o texto.
- **RT-24** Vídeo: 480p, 24 fps e até 600 kbps.
- **RT-25** Prefira a mesma região. Aceite outra após 2 s. Evite repetir o par por 10 min; libere após 10 s de espera.
- **RT-26** Encerre a tentativa sem conexão em 8 s e volte à fila.

### 7.4 Desempenho e qualidade

- **RT-30** Suporte 10 mil pessoas online no Random Call.
- **RT-31** p95: pareamento < 500 ms com alguém na fila e vídeo < 3 s.
- **RT-32** Falha de conexão < 3 %.
- **RT-33** Cada tela trata carregamento, vazio e erro.
- **RT-34** `typecheck`, `lint`, testes, build, BDD e Playwright passam no CI.
- **RT-35** Publicação: HTTPS, WSS, segredos fora do Git, monitoramento, backup e rollback.
- **RT-36** Atenda a LGPD. Registre versão e data de cada aceite.

## 8. Bloqueios para abrir ao público

- Verificação de idade (EP32) ativa.
- Fila de análise de denúncias ativa.
- Política de IP definida: P2P direto (`all`) expõe o IP; `relay` custa mais.
- Opção de gerar um novo crachá desenhada e entregue.
- Prazo de retenção de IP e dados do aparelho aprovado pelo jurídico.

## 9. Fora da v1

- Marketplace de produto físico.
- Vitrine pública de packs.
- Compliance de todos os países no primeiro dia.

## 10. Decisões abertas

- Identificação: a visão cita fingerprint; o EP01 usa UUID. Atualize a visão ou o EP01.
- Primeira tela: a visão cita Reels e Lives; o app abre no Random Call. Atualize a visão.
- Cidade na chamada: o hi-fi mostra; a origem do dado não está definida (o EP02 estima só a UF por IP).
- Menu `+` na chamada do celular: o wireframe leva a Foto (EP06); o plano EP02 exclui foto no chat.
- Pagamento: o épico prevê Pix primeiro; o wireframe cita Pix, cartão e boleto.
- Marca 1.0 e perfil público sem preço aguardam aprovação.
- Fotos próprias com autorização de imagem ainda não existem.
- Plataforma de pagamento ainda não foi contratada.
- Domínios `clozzy.app` e `clozzy.chat`: confirme a compra.

## 11. Estado atual

- Design system React do EP01: pronto.
- API do EP01: sessão, perfil, avatar e ciclo de vida prontos.
- Faltam na API: nome e crachá (TSK-017 e TSK-018).
- Web do EP01: usa o desenho antigo com API simulada. Faltam TSK-019 a TSK-023 e TSK-016.
- EP02: plano pronto; implementação não iniciada.
