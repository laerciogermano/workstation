# Clozzy — Tecnologia backend

**Escopo:** EP01 Conta simplificada (base para o restante).  
**Visão:** [`../../README.md`](../../README.md) · **Wireframe:** [`../wireframes/completo.html`](../wireframes/completo.html)#ep01

## Decisão

| Camada | Tecnologia | Motivo |
|--------|------------|--------|
| Runtime | Node.js 22 LTS + TypeScript `strict` | Padrão do workspace + [`core/definir-projeto-moderno`](../../../core/definir-projeto-moderno/README.md) |
| API | NestJS 11 (modular monolith) | Mesmo padrão de `conectmax/vendas/api` e `board` |
| Contrato | REST JSON + ValidationPipe / class-validator | Contratos: [`endpoints-conta-simplificada.md`](endpoints-conta-simplificada.md); OpenAPI na implementação Nest |
| Auth / sessão | JWT Bearer + UUID de aparelho (conta implícita) | F01–F03, F06, F08: já entra cadastrado; sair / desativar / excluir; transporte sem cookie |
| Banco | PostgreSQL 16 | Fonte da verdade; schema `clozzy` |
| ORM | TypeORM | Alinhado a `conectmax/vendas/api` |
| Mídia (foto) | **MinIO** (data dir no disco local) + URL assinada; API S3 — prod pode apontar R2/S3 sem mudar código | F03 foto de perfil; lab sem cloud |
| Logs | Pino (stdout, redact de segredos) | Twelve-Factor |
| Testes | Jest (unit + e2e Nest) | Stack Nest do lab |

## Viabilidade EP01

| Feature | Cobre? |
|---------|--------|
| F01 Sessão UUID / conta implícita | Sim — device UUID → conta + JWT |
| F02 Hub conta | Sim — REST `/me` |
| F03 Foto perfil | Sim — upload → object storage |
| F06 Crachá | Sim — dados da conta (PDF/imagem no front) |
| F08 Sair / desativar / excluir | Sim — invalidate JWT + flags na conta |

## Fora deste corte

Redis/BullMQ, WebRTC, Pix, streaming de mídia — outros EPs.

## Antes → depois

| Antes | Depois |
|-------|--------|
| Sem stack backend Clozzy | NestJS + PG 16 + TypeORM + JWT Bearer/UUID + MinIO (disco local) |
| JWT em cookie httpOnly | JWT no body (`accessToken`) + header `Authorization: Bearer` |
| Object storage genérico S3/R2 | Lab: MinIO com data dir no disco; mesma porta S3 |

## Rollback

Remover este arquivo; ignorar a stack até nova ADR. Sem código de API ainda.
