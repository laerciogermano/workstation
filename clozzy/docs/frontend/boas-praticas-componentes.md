# Boas práticas / tendências — componentes frontend (EP01 Conta)

**Escopo:** subsidiar inventário e API de componentes UI (card *Definir componentes*).  
**Alvo:** [`../screens.md`](../screens.md) TELA-22 · wireframe [`../wireframes/completo.html`](../wireframes/completo.html)#ep01 · marca Clozzy.  
**Nota:** stack canônica em [`tecnologia.md`](tecnologia.md) (React 19 + Vite SPA). Práticas abaixo seguem agnósticas onde couber; exemplos alinhados à decisão.

## Veredito vs Clozzy hoje

| Prática de mercado | Clozzy hoje | Ação |
|--------------------|-------------|------|
| Tokens semânticos (cor/espaço/tipo/raio) antes de componentes | ✅ marca (Gabarito · Figtree · verde) + protótipo hi-fi | Extrair tokens nomeados (`surface`/`text`/`accent`) no inventário |
| Camadas: primitives → compostos → features | ❌ sem `components.md` | Inventariar em 3 camadas (ver § recomendações) |
| Composição > prop explosion (`variant`/`size` union, não booleans) | wireframes usam classes ad-hoc (`.btn` `.av`) | Contratos tipados no inventário |
| Headless/comportamento separado do visual (dialog, sheet, menu) | só markup estático no wireframe | No EP01: sheet de confirmação sair/excluir + picker de avatar |
| Controlled/uncontrolled estável (`value`/`defaultValue`/`onValueChange`) | n/a | Padrão obrigatório em AvatarEditor, ConfirmSheet |
| Estado de produto fora do design system | n/a | `AccountHub` / sessão = feature; `Avatar`/`Button`/`ListRow` = DS |
| Sessão implícita (app abre já “logado”; onboarding progressivo) | ✅ F01 wireframe + API `/v1/sessions` | Shell não bloquear feed/Conta atrás de login formal |
| Skeleton > spinner; empty/error com `code` da API | protótipo visual sem estados | Spec de loading/empty/error por tela EP01 |
| Motion só explica estado (`prefers-reduced-motion`) | marca/motion lab disponíveis | Micro: press/sheet; sem fade-up decorativo |
| Copy-in de kit (shadcn-like) vs lib opaca | n/a | Preferir primitivos no repo + tokens; evitar UI kit Material genérico |
| a11y no contrato do primitivo (nome, foco, teclado) | wireframe sem ARIA | Avatar botão, listas, sheets com nome acessível |

## Tendências úteis (2025–2026)

1. **Tokens → primitivos → features** — design system não embute regra de negócio; `AccountScreen` compõe `Avatar` + `ListRow` + `ConfirmSheet`.
2. **Headless + styled** — comportamento (foco, dismiss, ARIA) reutilizável; visual = tokens Clozzy (não Radix/Paper cru).
3. **Compound components** — só onde há estado compartilhado (`ConfirmSheet.Title` / `.Actions`); botão simples = props.
4. **Sessão social-first** — gate por *completude de perfil* quando a ação pedir (EP21), não por “logged out” no bootstrap (Bluesky / EP02 visão).
5. **Listas longas** — sentinel / virtualização no feed (EP16+); EP01 Conta = lista curta, sem over-engineer.
6. **Upload de avatar** — preview local → multipart API → URL assinada no `Account`; estados: idle / picking / uploading / error (`PAYLOAD_TOO_LARGE` etc.).
7. **Calm product UI** — tipografia de marca + hierarquia clara; glass só em overlay; anti-slop (sem purple SaaS / Inter default).

## Inventário mínimo EP01 ( Conta )

| Camada | Componente | Responsabilidade | Não faz |
|--------|------------|------------------|---------|
| **Primitive** | `Button` | CTA primary/ghost/danger · sizes | Navegar |
| | `Avatar` | Imagem / placeholder · sizes · `onPress` opcional | Upload |
| | `ListRow` | Ícone/avatar + título + meta + trailing | Fetch |
| | `TextField` | Input com label/erro (se editar handle no hub) | Validar no server |
| | `Skeleton` | Placeholder de hub Conta | |
| **Compound** | `ConfirmSheet` | Sair / desativar / excluir (título · corpo · ações) | Chamar API |
| | `AvatarEditor` | Pick → crop/preview → confirm/cancel | Persistir bytes |
| | `TabBar` / `Rail` | Nav Conta ativa (mobile/web) | Auth |
| **Feature** | `AccountHub` | Monta F02–F03, F06, F08; liga sessão + `/me` + avatar | Primitivos genéricos |
| | `SessionBootstrap` | Garante UUID local + `POST /sessions` uma vez | UI de Conta |

## Recomendações p/ *Definir componentes*

- ~~Publicar `components.md`~~ → [`../components.md`](../components.md) (props + estados F01–F03, F06, F08).
- Mapear cada F01–F03, F06, F08 do wireframe → 1 tela feature + primitivos reusados (feito no inventário).
- Contratos alinhados ao envelope API: UI ramifica em `error.code`, não em string livre.
- Adiar design system completo (Storybook, todos os atoms); EP01 = kit mínimo acima.
- Stack FE: escolher kit copy-in compatível (web: Radix/shadcn-like; RN: primitives + NativeWind/Unistyles) **depois** da decisão de tecnologia — não antes.

## Fontes

- https://feature-sliced.design/blog/component-architecture-guide  
- https://uiready.dev/system-design/component-library-api  
- https://samioda.com/en/blog/react-component-architecture-scalable-design-system  
- https://wolf-tech.io/blog/front-end-react-patterns-for-large-shared-components  
- https://deepwiki.com/bluesky-social/social-app/9-user-onboarding-and-authentication  
- https://dev.to/zeeshanali0704/frontend-system-design-facebook-news-feed-li3  
- https://expo.dev/blog/building-high-quality-uis-with-expo-and-nativewind  
- https://allreactnative.com/shadcn-react-native/  
- Lab: [`.cursor/design-refs/modern-2026/MODERN-UI-MOTION.md`](../../../.cursor/design-refs/modern-2026/MODERN-UI-MOTION.md) · anti-slop DS

## Rollback

Remover este arquivo, a linha em [`README.md`](README.md) / [`../README.md`](../README.md), e o anexo da atividade.
