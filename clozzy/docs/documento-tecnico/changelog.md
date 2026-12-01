# Change log

- Versão atual: **1.5.0**.
- A versão segue `MAIOR.MENOR.CORREÇÃO`.
- Suba `MAIOR` quando o contrato quebrar.
- Suba `MENOR` quando entrar função ou regra nova.
- Suba `CORREÇÃO` quando só corrigir um defeito.
- Registre cada entrega aqui, na mesma mudança do código.
- Use a mesma versão em `src/web/package.json` e `src/api/package.json`.
- As versões antes de 1.4.0 foram marcadas depois, pelo histórico do Git.

## 1.5.0 · 2026-12-01 · Conta no topo e Denunciados

- A conta fica no canto de cima, à direita, acima do seu quadro (RN-16).
- No navegador, o menu fica oculto na chamada. Os três traços abrem o menu (RN-17).
- Sem rosto na câmera, um aviso pede para colocar o rosto (RN-18).
- O seu quadro vira retrato de celular, 9:16 (RN-19).
- Configurações ganha **Denunciados**: listar e remover (RN-20).
- Rotas novas: `GET` e `DELETE /v1/random-call/reports`.
- Campo com foco não ganha borda (RNF-37).
- No iPhone, a localização bloqueada mostra os passos e recarrega (EP03 RN-10).
- O telefone de desligar, Stop e voltar fica preenchido (RNF-33).

## 1.4.0 · 2026-12-01 · Ajustes da chamada

- Denunciar toca um som de tirar foto. A caixa mostra a foto, com **denunciar** e **cancelar** (RN-15).
- Seu quadro aceita tamanho livre pelo canto, por dois dedos ou por `+` e `−`. Um toque volta ao original (RN-13).
- As abas Random Call · Pessoas próximas ficam menores, no topo e no centro (RN-14).
- O tempo fica embaixo do perfil da pessoa (RN-14).
- Os botões mudam de ordem. Denunciar fica longe e Pular fica à mão (RN-14).
- Voltar é verde, Stop e desligar são vermelhos, Denunciar é laranja. Todos com texto branco (RNF-33).
- Stop e Voltar do navegador usam o telefone do celular (RNF-33).
- O fundo da página e a barra do navegador ficam pretos na chamada, também no iOS (RNF-30).
- A chamada respeita as áreas seguras do aparelho (RNF-34).

## 1.3.1 · 2026-12-01 · Fundo preto no tema Claro

- Menu, palco e conversa ficam pretos no tema Claro. As caixas seguem o tema (RNF-30).

## 1.3.0 · 2026-12-01 · Pessoas próximas, rosto e curtida

- EP03: pareamento por localização.
- EP04: sem rosto, o seu vídeo fica preto.
- EP05: curtir durante a chamada.
- EP02: a Conta abre sobre a chamada sem encerrar (RN-11).
- EP02: aumentar o quadro da própria câmera (RN-12).

## 1.2.0 · 2026-11-30 · Uso no celular

- Inverter a câmera frontal e traseira.
- A caixa de permissão não aparece quando a permissão já existe.
- A web usa proteções de aplicativo no celular: sem zoom e sem arrasto da página.

## 1.1.0 · 2026-11-30 · Random Call

- EP02: chamada de vídeo 1 a 1, fila, conversa e denúncia.
- Sessão com JWT, sem cookie. Resposta JSON sem envelope.
- Publicação em `clozzy.chat`.

## 1.0.0 · 2026-11-29 · Conta simplificada

- EP01: entrada sem cadastro, perfil, foto, nome, tema, crachá e saída (F01 a F08).
