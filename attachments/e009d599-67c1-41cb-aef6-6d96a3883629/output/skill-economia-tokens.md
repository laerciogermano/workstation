---
name: economia-tokens
description: Otimiza custo de tokens no Claude Code — roteamento de modelo, skills sob demanda, CLAUDE.md enxuto. Use ao pedir economia, custo, tokens, Haiku/Sonnet/Opus ou China (Qwen/GLM/Kimi).
---

# Economia de tokens

## Modelo (maior alavanca)
- Mecânico/verificável por script → Haiku (`model: haiku` em subagent)
- Coding rotineiro → Sonnet
- Arquitetura / julgamento ambíguo / alto risco → Opus
- Preço por *tarefa concluída* (inclui retries), não por token unitário
- China / alto volume: Qwen / GLM / Kimi em gateway — validar qualidade vs preço

## Contexto
- CLAUDE.md < ~200 linhas; workflows → Skills (carregam on-demand)
- Skills: corpo curto; refs/templates em arquivos secundários (progressive disclosure)
- Não instalar catálogos grandes (100+ skills) — always-on sobe em todo turno
- Medir: `claude plugin details <nome>` (Always-on) e `/usage`

## Sessão
- `/clear` entre tarefas distintas
- Compactar antes de idle longo
- Preferir Matt Pocock (sob demanda) a Superpowers (pipeline + subagents caros) em budget apertado
- Orquestrador passa *paths*, não payloads grandes

## Plugins deste lab
- Core on: feature-dev, code-review, commit-commands, code-simplifier, frontend-design, mattpocock-skills, skill-creator, security-guidance, pr-review-toolkit, document-skills, example-skills
- Off até precisar: claude-api, hookify, agent-sdk-dev, claude-code-setup, ralph-loop → `claude plugin enable <nome>`
