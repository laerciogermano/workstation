# 051 — Implementar todos os épicos

- **Data:** 2026-12-25
- **Projeto:** Clozzy

## Prompt original

```text
implemente todos os epicos do clozzy
```

## Interpretação

- Seguir a numeração do wireframe (EP01–EP36), a mesma do código e do documento técnico.
- EP01 a EP05 do plano de implementação já existiam.
- Pagamento e IA entram atrás de uma interface, com implementação simulada.
- Cada área tem uma chave para desligar. Sem commit e sem deploy.

## O que foi feito

- API: módulos `social`, `direct`, `content`, `commerce`, `community` e `realtime`, com 4 migrations.
- Web: telas das áreas novas, menu, rodapé, chamadas e lives.
- Exclusão de conta passa a apagar os dados novos.
- Versão 1.6.0. Regras e pendências em `docs/documento-tecnico/epicos-06-36.md`.
