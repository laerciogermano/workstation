# Estrutura do documento técnico

Épico completo preenche todas as seções abaixo. Rascunho (`sectionsOnly` no build) declara só as seções prontas (ex.: EP03 Pessoas próximas e EP05 Curtir: visão + requisitos + front/back do plano, sem wireframe/hi-fi/DS/classes; EP04 Detecção facial: o mesmo + wireframe `ep04df*`, sem hi-fi/DS/classes). Conta sem encerrar a chamada fica no EP02 (RN-11), não como épico. Random Like (roleta) ≠ EP05 Curtir. Aumentar o PiP da própria câmera é RN-12 do EP02.

## 1. Visão do projeto

- Contexto
- Objetivo
- Escopo
- Benefícios
- Restrições
- Riscos

## 2. Requisitos negociais e não negociais (épicos)

- BDD

## 3. Arquitetura frontend

- Wireframe
- Protótipo hi-fi
- Requisitos técnicos
- Módulos
- Diagrama de classes
- Árvore de arquivos
- Boas práticas

## 4. Arquitetura backend

- Stack
  - Bullets objetivos
- Diagrama de componentes
- Requisitos técnicos
- Módulos
- Modelagem de dados
  - Diagrama de classes
  - Dicionário
- Diagrama de classes
- Endpoints e contratos
- Diagramas de sequência
- Árvore de arquivos
- Boas práticas

## Change log

- Fica fora do filtro por épico: é a opção **Change log** do seletor.
- Fonte: `changelog.md`. A versão do topo aparece no menu e abre o histórico.
- Registre cada entrega na mesma mudança do código.
- O build falha se `src/web` ou `src/api` tiver outra versão.
