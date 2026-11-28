# Boas práticas / tendências — componentes frontend (EP01 Conta)

**Escopo:** subsidiar inventário e API de componentes UI (card *Definir componentes*).  
**Alvo:** [`../../../clozzy/docs/screens.md`](../../../clozzy/docs/screens.md) TELA-22 · wireframe [`../../../clozzy/docs/wireframes/completo.html`](../../../clozzy/docs/wireframes/completo.html)#ep01 · marca Clozzy.  
**Nota:** stack FE ainda em aberto — práticas **agnósticas**; React/RN só como referência de mercado.

## Veredito vs Clozzy hoje

| Prática de mercado | Clozzy hoje | Ação |
|--------------------|-------------|------|
| Tokens semânticos (cor/espaço/tipo/raio) antes de componentes | ✅ marca (Gabarito · Figtree · verde) + protótipo hi-fi | Extrair tokens nomeados (`surface`/`text`/`accent`) no inventário |
| Camadas: primitives → compostos → features | ❌ sem `components.md` | Inventariar em 3 camadas |
| Composição > prop explosion (`variant`/`size` union, não booleans) | wireframes usam classes ad-hoc (`.btn` `.av`) | Contratos tipados no inventário |
| Headless/comportamento separado do visual (dialog, sheet, menu) | só markup estático no wireframe | EP01: sheet sair/excluir + picker avatar |
| Controlled/uncontrolled estável (`value`/`defaultValue`/`onValueChange`) | n/a | Padrão em AvatarEditor, ConfirmSheet |
| Estado de produto fora do design system | n/a | `AccountHub` / sessão = feature; `Avatar`/`Button`/`ListRow` = DS |
| Sessão implícita (abre já “logado”; onboarding progressivo) | ✅ F01 + API `/v1/sessions` | Shell sem login formal no bootstrap |
| Skeleton > spinner; empty/error com `code` da API | protótipo sem estados | Spec loading/empty/error por tela EP01 |
| Motion só explica estado (`prefers-reduced-motion`) | marca/motion lab ok | Micro: press/sheet; sem fade-up decorativo |
| Copy-in de kit vs lib opaca | n/a | Primitivos no repo + tokens; evitar Material genérico |
| a11y no contrato do primitivo | wireframe sem ARIA | Avatar botão, listas, sheets com nome acessível |

## Tendências úteis (2025–2026)

1. **Tokens → primitivos → features** — DS sem regra de negócio; Conta compõe Avatar + ListRow + ConfirmSheet.
2. **Headless + styled** — foco/dismiss/ARIA reutilizáveis; visual = tokens Clozzy.
3. **Compound** — só com estado compartilhado (`ConfirmSheet.*`); botão simples = props.
4. **Sessão social-first** — gate por completude (EP21), não “logged out” no boot.
5. **Listas longas** — virtualização no feed (EP16+); Conta = lista curta.
6. **Upload avatar** — preview → multipart → URL assinada; estados idle/picking/uploading/error.
7. **Calm product UI** — tipografia de marca; glass só em overlay; anti-slop.

## Inventário mínimo EP01

| Camada | Componente | Responsabilidade | Não faz |
|--------|------------|------------------|---------|
| **Primitive** | `Button` · `Avatar` · `ListRow` · `TextField` · `Skeleton` | UI reutilizável | Fetch / regra de conta |
| **Compound** | `ConfirmSheet` · `AvatarEditor` · `TabBar`/`Rail` | Coordenar subpartes | Chamar API |
| **Feature** | `AccountHub` · `SessionBootstrap` | F01–F05 + `/me` + sessão | Atoms genéricos |

## Recomendações p/ *Definir componentes*

- Publicar `components.md` com props + estados (loading/empty/error).
- Mapear F01–F05 → 1 feature + primitivos reusados.
- UI ramifica em `error.code` do envelope API.
- Kit mínimo EP01; Storybook completo depois.
- Escolher kit copy-in **após** tecnologia FE.

## Fontes

- https://feature-sliced.design/blog/component-architecture-guide  
- https://uiready.dev/system-design/component-library-api  
- https://samioda.com/en/blog/react-component-architecture-scalable-design-system  
- https://wolf-tech.io/blog/front-end-react-patterns-for-large-shared-components  
- https://deepwiki.com/bluesky-social/social-app/9-user-onboarding-and-authentication  
- https://dev.to/zeeshanali0704/frontend-system-design-facebook-news-feed-li3  
- https://expo.dev/blog/building-high-quality-uis-with-expo-and-nativewind  
- https://allreactnative.com/shadcn-react-native/  
- Lab: `.cursor/design-refs/modern-2026/MODERN-UI-MOTION.md`

## Rollback

Remover este anexo e o canônico `clozzy/docs/frontend/boas-praticas-componentes.md` (+ linhas nos READMEs).
