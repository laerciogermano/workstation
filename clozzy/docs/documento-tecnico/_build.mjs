// Gera clozzy-documento-tecnico.html: documento único, offline, com filtro por épico.
// Uso: npm install && node _build.mjs
// Precisa de Google Chrome e da web com `npm install` (padrão ../../web; outra pasta: WEB=/caminho/clozzy/web).
// Sem a pasta no disco, na raiz do repositório (a web importa arquivos de ../marca e ../docs):
//   mkdir -p /tmp/cz && git archive dbb8a0b1 clozzy/web | tar -x -C /tmp/cz
//   ln -s "$PWD/clozzy/marca" "$PWD/clozzy/docs" /tmp/cz/clozzy/ && (cd /tmp/cz/clozzy/web && npm ci)
//   WEB=/tmp/cz/clozzy/web node clozzy/docs/documento-tecnico/_build.mjs
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const docs = resolve(here, '..')
const root = resolve(docs, '..') // clozzy/
const web = resolve(process.env.WEB || join(root, 'web'))
const hifi = join(docs, 'prototipo-hifi')
const deps = createRequire(join(process.env.DEPS || here, 'package.json'))
const { marked } = deps('marked')
const mermaidJs = deps.resolve('mermaid').replace(/dist\/.*$/, 'dist/mermaid.min.js')
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const tmp = mkdtempSync(join(tmpdir(), 'cz-doc-'))
/* código entregue do EP01: base da árvore de arquivos */
const CODE_REF = process.env.CODE_REF || 'dbb8a0b1'

const read = (...p) => readFileSync(join(...p), 'utf8')
const MIME = { svg: 'image/svg+xml', jpg: 'image/jpeg', ttf: 'font/ttf' }
const dataUri = (file) => `data:${MIME[file.split('.').pop()]};base64,${readFileSync(file).toString('base64')}`
const inlineScript = (js) => js.replace(/<\/script/gi, '<\\/script')
const jsonScript = (value) => JSON.stringify(value).replace(/</g, '\\u003c')
/* troca obrigatória: falha o build se a fonte mudou */
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`trecho não encontrado: ${from}`)
  return text.replace(from, () => to)
}
const swaps = (text, list) => list.reduce((t, [from, to]) => swap(t, from, to), text)

/* ---------- fontes ---------- */
const plans = {
  EP01: read(root, 'implementation-plan/EP-01-conta-simplificada.md'),
  EP02: read(root, 'implementation-plan/EP-02-random-call.md'),
}
const pages = { EP01: read(docs, 'ep01/conteudo.html'), EP02: read(docs, 'ep02/conteudo.html') }
const requirements = read(docs, 'requisitos.md')

/* texto abaixo de um título (## ou ###) até o próximo do mesmo nível */
function section(md, title) {
  const lines = md.split('\n')
  const start = lines.findIndex((l) => /^##+ /.test(l) && l.replace(/^#+ /, '').trim() === title)
  if (start < 0) throw new Error(`seção não encontrada: ${title}`)
  const level = lines[start].match(/^#+/)[0].length
  let end = start + 1
  let fenced = false
  for (; end < lines.length; end++) {
    if (lines[end].startsWith('```')) fenced = !fenced
    const h = !fenced && lines[end].match(/^(#+) /)
    if (h && h[1].length <= level) break
  }
  return lines.slice(start + 1, end).join('\n').replace(/^---\s*$/gm, '').trim()
}
/* links para arquivos do repositório viram texto: o documento é autônomo */
const markdown = (md, shift = 1) =>
  marked.parse(md)
    .replace(/<a href="(?!https:)[^"]*">([\s\S]*?)<\/a>/g, '$1')
    .replace(/<a href=/g, '<a target="_blank" rel="noopener noreferrer" href=')
    .replace(/<(\/?)h([1-6])/g, (_, slash, n) => `<${slash}h${Math.min(6, Number(n) + shift)}`)
const escapeHtml = (s) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;')
const mermaidOf = (md, title) => {
  const m = section(md, title).match(/```mermaid\n([\s\S]*?)```/)
  if (!m) throw new Error(`sem diagrama em: ${title}`)
  return escapeHtml(m[1]).trim()
}
/* miolo de uma <section id> do documento do épico, sem o <h2> */
function part(ep, id) {
  const m = pages[ep].match(new RegExp(`<section id="${id}">\\s*<h2>[\\s\\S]*?</h2>([\\s\\S]*?)</section>`))
  if (!m) throw new Error(`${ep}: sem seção ${id}`)
  return m[1].replaceAll('{{frame:hifi}}', '').replaceAll('{{frame:ds}}', '')
}
/* bloco <h3>título</h3> … até o próximo <h3> */
function block(html, title) {
  const start = html.indexOf(`<h3>${title}</h3>`)
  if (start < 0) throw new Error(`sem bloco: ${title}`)
  const end = html.indexOf('<h3>', start + 4)
  return html.slice(start + `<h3>${title}</h3>`.length, end < 0 ? undefined : end)
}
const h3 = (title, html) => `<h3>${title}</h3>${html}`
const fill = (ep, html) => html
  .replace(/\{\{mermaid-plano:([^}]+)\}\}/g, (_, t) => mermaidOf(plans[ep], t))
  .replace(/\{\{plano:([^}]+)\}\}/g, (_, t) => markdown(section(plans[ep], t)))

/* ---------- boas práticas ---------- */
const EP01_PRACTICES = {
  'Front-end': ['Componentes React', 'Estado', 'TanStack Query', 'React Router', 'Estilo (CSS)', 'Acessibilidade', 'Desempenho web', 'Segurança no navegador'],
  'Back-end': ['NestJS', 'Contratos REST e validação', 'Erros e logs', 'Segurança da API', 'Imagem e armazenamento', 'TypeORM', 'PostgreSQL'],
  'Comum': ['Escrita de código', 'Nomes', 'TypeScript', 'Testes', 'Docker Compose', 'CI (GitHub Actions)', 'Dependências (npm)', 'Git'],
}
/* regra do EP01 que não existe em outro épico: sai (null) ou muda de texto */
const ONLY_EP01 = {
  'Estado': [['- Não adicione biblioteca de estado global no EP01.', '- Não adicione biblioteca de estado global.']],
  'TanStack Query': [['- Defina `staleTime` por consulta. `[\'me\']`: menos que 1 h.', '- Defina `staleTime` por consulta.'], ['- Use `gcTime: 0` no código do crachá.\n', null], ['- Não faça atualização otimista em F08.\n', null]],
  'Desempenho web': [['- Carregue as bibliotecas de QR só em F06 e F07 (`import()`).\n', null]],
  'Segurança no navegador': [['- Não coloque token ou código em URL ou log.', '- Não coloque token em URL ou log.'], ['- Não carregue script de terceiro. Sirva o `.wasm` pela própria web.', '- Não carregue script de terceiro.'], ['- Restrinja a câmera com `Permissions-Policy: camera=(self)`.', '- Restrinja câmera e microfone com `Permissions-Policy`: `camera=(self)` e `microphone=(self)`.']],
  'Erros e logs': [['`deviceToken`, `accessToken` e o código do crachá.', '`deviceToken` e `accessToken`.']],
  'Segurança da API': [['- Guarde no banco só o hash do código do crachá. Não guarde JWT.', '- Não guarde JWT no banco.'], ['- Emita tokens novos na entrada e na entrada por crachá.\n', null]],
  'TypeORM': [['- Trave a conta (`pessimistic_write`) antes de mudar o ciclo de vida.\n', null]],
}
function practice(ep, title) {
  let md = `${section(plans.EP01, title)}\n`
  if (ep !== 'EP01') md = (ONLY_EP01[title] || []).reduce((t, [from, to]) => swap(t, from, to ?? ''), md)
  return `<h4>${title}</h4>${markdown(md)}`
}
const group = (ep, name) => `<div class="cols">${EP01_PRACTICES[name].map((t) => `<div>${practice(ep, t)}</div>`).join('')}</div>`

/* ---------- design system (build do Vite embutido) ---------- */
async function designSystem() {
  if (!existsSync(join(web, 'node_modules'))) throw new Error(`rode \`npm install\` em ${web} (ou use WEB=)`)
  const { build } = await import(pathToFileURL(join(web, 'node_modules/vite/dist/node/index.js')))
  const out = join(tmp, 'ds')
  await build({
    root: web,
    configFile: join(web, 'vite.config.ts'),
    logLevel: 'error',
    build: {
      outDir: out,
      emptyOutDir: true,
      assetsInlineLimit: 100_000_000,
      cssCodeSplit: false,
      modulePreload: false,
      rollupOptions: { input: join(web, 'design-system.html'), output: { inlineDynamicImports: true } },
    },
  })
  const assets = readdirSync(join(out, 'assets'))
  const bundle = (ext) => assets.filter((f) => f.endsWith(ext)).map((f) => read(out, 'assets', f)).join('\n')
  let js = bundle('.js')
  for (const f of readdirSync(join(web, 'public/brand'))) js = js.replaceAll(`/brand/${f}`, dataUri(join(web, 'public/brand', f)))
  let html = read(out, 'design-system.html')
    .replace(/<script type="module"[^>]*><\/script>/g, '')
    .replace(/<link rel="(stylesheet|icon|modulepreload)"[^>]*>/g, '')
  /* fora do EP01: só as peças que o épico usa, sem as telas da conta */
  const scope = `const EPIC='__EPIC__';
if(EPIC==='EP02'){
const KEEP=['Brand','Button','IconButton','Avatar','ListRow','Notice','Toast'];
const HIDE=['Componentes de aplicação','Telas do EP01'];
new MutationObserver(()=>{
document.querySelectorAll('section[aria-label]').forEach((s)=>{if(HIDE.includes(s.getAttribute('aria-label')))s.style.display='none'});
document.querySelectorAll('article h3').forEach((h)=>{if(!KEEP.includes(h.textContent))h.parentElement.style.display='none'});
const t=document.querySelector('header h1');if(t&&t.textContent.includes('EP01'))t.textContent='Design system · EP02 Random Call · Clozzy';
const b=[...document.querySelectorAll('header button')].find((x)=>x.textContent==='Personalizar marca');if(b)b.style.display='none';
}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
}`
  html = swap(html, '</head>', `<style>${bundle('.css')}</style><script>${scope}</script></head>`)
  return swap(html, '</body>', `<script type="module">${inlineScript(js)}</script></body>`)
}

/* ---------- hi-fi (protótipo filtrado no épico) ---------- */
function prototype() {
  const assets = {}
  for (const dir of ['brand', 'img']) {
    for (const f of readdirSync(join(hifi, dir))) if (MIME[f.split('.').pop()]) assets[`${dir}/${f}`] = dataUri(join(hifi, dir, f))
  }
  const css = ['styles.css', 'web/web.css', 'views.css'].map((f) => read(hifi, f)).join('\n')
    .replace(/url\((?:\.\.\/)?((?:fonts|brand|img)\/[^)'"]+)\)/g, (_, p) => `url(${dataUri(join(hifi, p))})`)
  const only = '.masthead,.bar-top,#decisoes,#rastreio,footer.site,[data-visuals],.panel .frow:not([aria-label=Tema]):not([aria-label=Dispositivo]),#gallery .ep:not(#__epic__){display:none!important}'

  const page = read(hifi, 'index.html')
  let body = page.slice(page.indexOf('<body>') + 6, page.indexOf('</body>'))
  body = body.replace(/<br>Link direto:[\s\S]*?(?=<\/p>)/, '').replace(/<script[\s\S]*?<\/script>\s*/g, '').replace(/(?:brand|img)\/[\w-]+\.(?:svg|jpg)/g, (m) => assets[m] || m)

  const scripts = []
  for (const m of page.matchAll(/<script(?: src="([^"?]+)[^"]*")?>([\s\S]*?)<\/script>/g)) {
    const [, src, inline] = m
    if (src === 'js/wireframe.js' || src === 'js/wf-mode.js') continue // o wireframe tem seção própria
    let js = src ? read(hifi, src) : inline
    if (src === 'js/app.js') {
      js = swaps(js, [
        ['const picked = savedEps();', 'const picked = new Set([EPIC]);'],
        ['const phone = (id, t = theme, level = 0) =>', 'const rawPhone = (id, t, level) =>'],
        ['/* js/epic.js */', '\nconst phone = (id, t = theme, level = 0) => withAssets(rawPhone(id, t, level));'],
        ['<img class="wm" src="${A}brand/logo-horizontal-preto-transparente.svg"', `<img class="wm" src="\${withAssets('brand/logo-horizontal-preto-transparente.svg')}"`],
        ['  if (!META[id]) return;\n  if (push', "  if (!META[id]) return;\n  if (EPIC === 'EP01' && id.startsWith('ep02')) id = 'ep02f01';\n  if (push"],
        ['\nbuild();\n', "\nif (EPIC === 'EP01') placeholderHome();\nbuild();\nif (EPIC === 'EP01') $('#jump option[value=ep02f01]').textContent = 'Tela provisória';\n"],
        ['<div class="code-xl">${short(m.id)}</div>', '<div class="code-xl">${m.code ?? short(m.id)}</div>'],
      ])
    }
    scripts.push(js)
  }
  const boot = `const EPIC='__EPIC__';
const ASSETS=${JSON.stringify(assets)};
const withAssets=(html)=>html.replace(/(?:brand|img)\\/[\\w-]+\\.(?:svg|jpg)/g,(m)=>ASSETS[m]||m);
const WF={on:()=>false};
/* no EP01 o destino da entrada é uma tela provisória: as telas do épico seguinte ficam fora */
function placeholderHome(){
  const html='<div class="body center">'+title('Random Call','Tela provisória.')+btn('Configurações',go('ep01f02'),'primary')+'</div>';
  MOBILE.ep02f01=SCREENS.ep02f01={html,cls:''};
  META.ep02f01={...META.ep02f01,name:'Tela provisória',funcs:['Botão Configurações'],ep:EPS[0],p:['comum'],code:''};
  ORDER.splice(ORDER.indexOf('ep02f01'),1);
}
/* dentro de um iframe srcdoc o endereço não pode mudar */
{const r=history.replaceState.bind(history);history.replaceState=(...a)=>{try{r(...a)}catch(e){}};}`

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Clozzy · hi-fi __EPIC__</title><style>${css}\n${only}</style></head><body>${body}${[boot, ...scripts].map((s) => `<script>${inlineScript(s)}</script>`).join('')}</body></html>`
}

/* ---------- wireframe (cartões do épico) ---------- */
const wirePage = read(docs, 'wireframes/completo.html')
const wireCss = wirePage.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/^body\{/gm, ':host{')
function wireframe(ep) {
  const cards = [...wirePage.matchAll(new RegExp(`<article class="card[^"]*" id="${ep.toLowerCase()}f\\d\\d"[\\s\\S]*?</article>`, 'g'))].map((m) => m[0])
  if (!cards.length) throw new Error(`sem wireframe: ${ep}`)
  let html = cards.join('')
  if (ep === 'EP01') {
    const drop = (re) => {
      if (!re.test(html)) throw new Error(`wireframe mudou: ${re}`)
      html = html.replace(re, '')
    }
    drop(/<div class="rail-item(?: on)?">(?:Random Like|Feed|Shorts|Lives|Explorar|\+|Direct)<\/div>/g)
    drop(/<div class="list-row"><div class="grow">(?:completar cadastro|notificações)<\/div>(?:(?!<div class="list-row">)[\s\S])*?›<\/(?:a|div)><\/div>/g)
    drop(/<li>Foto sem anel: ainda não há stories<\/li>/g)
    drop(/<div class="btn[^"]*"[^>]*>compartilhar<\/div>/g)
  }
  /* o wireframe é estático: a navegação fica no hi-fi */
  return html.replace(/ href="#\w+"/g, '')
}

/* ---------- árvore de arquivos ---------- */
const hidden = /\.(svg|module\.css)$|package-lock\.json$/
function renderTree(entries) {
  const top = {}
  for (const [path, mark] of entries) {
    const parts = path.split('/')
    let node = top
    parts.slice(0, -1).forEach((p) => { node = node[p] ||= {} })
    node[parts.at(-1)] = { mark }
  }
  const isDir = (v) => !('mark' in v)
  const TAG = { '+': 'ins', '~': 'mark', '−': 'del' }
  const lines = (node, pad) => Object.entries(node)
    .sort(([a, x], [b, y]) => isDir(y) - isDir(x) || a.localeCompare(b))
    .flatMap(([name, v], i, all) => {
      const last = i === all.length - 1
      const label = escapeHtml(name)
      const text = isDir(v) ? `${label}/` : v.mark ? `<${TAG[v.mark]}>${label}  ${v.mark}</${TAG[v.mark]}>` : label
      return [`${pad}${last ? '└── ' : '├── '}${text}`, ...(isDir(v) ? lines(v, pad + (last ? '    ' : '│   ')) : [])]
    })
  return `<pre><code>${lines(top, '').join('\n')}</code></pre>`
}
const columns = (trees) => `<div class="cols arvore">${trees.map(([name, html]) => `<div><h4>${name}</h4>${html}</div>`).join('')}</div>`

/* diferença entre o código do commit e o plano atual (JWT, sem cookie e sem envelope) */
const EP01_PENDING = {
  api: {
    '+': ['src/auth/token.service.ts', 'src/auth/token.service.spec.ts'],
    '−': ['src/auth/secret-token.ts', 'src/auth/session-cookie.ts', 'src/common/csrf.guard.ts', 'src/common/envelope.interceptor.ts', 'src/common/empty-meta.dto.ts'],
  },
  web: { '+': [], '−': [] },
}
function treeEp01() {
  const trees = ['api', 'web'].map((app) => {
    const files = new Map(execFileSync('git', ['ls-tree', '-r', '--name-only', CODE_REF, '.'], { cwd: root, encoding: 'utf8' })
      .split('\n').filter((f) => f.startsWith(`${app}/`) && !hidden.test(f)).map((f) => [f.slice(app.length + 1), '']))
    if (!files.size) throw new Error(`sem arquivos de ${app} em ${CODE_REF}`)
    for (const [mark, list] of Object.entries(EP01_PENDING[app])) {
      for (const f of list) {
        if ((mark === '+') === files.has(f)) throw new Error(`árvore desatualizada: ${mark} ${app}/${f}`)
        files.set(f, mark)
      }
    }
    return [`clozzy/${app}`, renderTree([...files])]
  })
  return `<ul>
<li>Base: código do EP01 no commit <code>${CODE_REF}</code>.</li>
<li>Esse código usa cookie e envelope. O plano atual troca: <ins>+ criar</ins> · <del>− remover</del>.</li>
<li>Os demais arquivos de sessão e de contrato mudam por dentro (JWT, sem envelope).</li>
<li>Ocultos: <code>*.module.css</code>, SVG e <code>package-lock.json</code>.</li>
</ul>${columns(trees)}`
}

const call = (...names) => names.map((n) => `src/features/random-call/${n}`)
const EP02_FILES = {
  'clozzy/api': {
    '+': ['src/random-call/random-call.module.ts', 'src/random-call/random-call.gateway.ts', 'src/random-call/matchmaking.service.ts', 'src/random-call/matchmaking.service.spec.ts', 'src/random-call/match-registry.ts', 'src/random-call/ice.service.ts', 'src/random-call/reports.controller.ts', 'src/random-call/reports.service.ts', 'src/random-call/report.entity.ts', 'src/random-call/dto/create-report.dto.ts', 'src/database/migrations/<ts>-ep02-random-call-reports.ts', 'test/bdd/ep-02.e2e-spec.ts'],
    '~': ['.env.example', 'package.json', 'src/app.module.ts', 'src/common/configure-app.ts', 'src/common/env.ts'],
  },
  'clozzy/web': {
    '+': ['playwright.config.ts', 'e2e/ep-02-random-call.spec.ts', ...call('useRandomCall.ts', 'useLocalMedia.ts', 'signaling.ts', 'peer.ts', 'RandomCallScreen.tsx', 'RandomCallScreen.test.tsx', 'PermissionCard.tsx', 'VideoStage.tsx', 'SelfPip.tsx', 'CallHeader.tsx', 'CallControls.tsx', 'SessionChat.tsx', 'PlusMenu.tsx')],
    '~': ['package.json', 'src/app/AppShell.tsx', 'src/app/routes.tsx'],
  },
  'clozzy/deploy': { '+': ['turnserver.conf'], '~': ['nginx-clozzy.conf'] },
}
const treeEp02 = () => `<ul>
<li>Arquivos do épico: <ins>+ criar</ins> · <mark>~ alterar</mark>.</li>
<li>Dependências novas: <code>@nestjs/websockets</code>, <code>@nestjs/platform-socket.io</code>, <code>socket.io</code> e <code>socket.io-client</code>.</li>
</ul>${columns(Object.entries(EP02_FILES).map(([name, marks]) => [name, renderTree(Object.entries(marks).flatMap(([mark, list]) => list.map((f) => [f, mark])))]))}`

/* ---------- requisitos ---------- */
const req = (title) => markdown(section(requirements, title), 2)

/* ---------- conteúdo por épico, na ordem do documento ---------- */
const SECTIONS = [
  ['arquitetura', 'Arquitetura de componentes'],
  ['praticas', 'Boas práticas back e front'],
  ['wireframe', 'Wireframe'],
  ['hifi', 'Design hi-fi'],
  ['design-system', 'Design system'],
  ['endpoints', 'Endpoints e contratos'],
  ['sequencias', 'Diagramas de sequência'],
  ['modelagem', 'Modelagem de dados'],
  ['tecnicos', 'Requisitos técnicos'],
  ['arvore', 'Árvore de arquivos'],
  ['bdd', 'BDD'],
  ['epico', 'Épico'],
]
const SUBSECTIONS = { epico: [['negociais', 'Requisitos negociais'], ['nao-negociais', 'Requisitos não negociais']] }
const wireSection = '<ul><li>Um cartão por função: celular e navegador.</li><li>A navegação fica no hi-fi.</li></ul><div data-wire></div>'
const frame = (kind) => `<figure class="quadro" data-frame="${kind}"><button type="button" data-full>Tela cheia</button></figure>`

function ep01() {
  const plano = part('EP01', 'plano')
  const arquitetura = swaps(part('EP01', 'arquitetura'), [['<h3>Contêineres</h3>', `${h3('Stack', markdown(section(plans.EP01, 'Stack'), 1))}<h3>Contêineres</h3>`]])
  const endpoints = part('EP01', 'endpoints')
    .replace('<th>Erros</th><th>Estado</th>', '<th>Erros</th>')
    .replace(/<td><em>[^<]*<\/em><\/td><\/tr>/g, '</tr>')
    .replace('<ul><li><em>migrar</em>: a rota existe no código, no padrão antigo, e muda na tarefa A3.</li></ul>', '')
  if (/<th>Estado<\/th>|<em>(migrar|TSK)/.test(endpoints)) throw new Error('coluna de estado não saiu')
  const sequencias = part('EP01', 'sequencias').replaceAll(' (TSK-017)', '').replaceAll(' (TSK-018)', '')
  const modelagem = swaps(part('EP01', 'modelagem'), [['<li>Migration nova (tarefa A2). Ela substitui a migration do padrão antigo, ainda não publicada.</li>', '']])
  const scope = swaps(block(plano, 'Escopo'), [['<th>TSK</th>', '']]).replace(/<td>[\d ·]+<\/td><\/tr>/g, '</tr>')

  return {
    title: 'Conta simplificada',
    arquitetura: fill('EP01', arquitetura),
    praticas: `<ul><li>Siga estas regras em todo código do épico.</li><li>Quebrar uma regra exige motivo escrito no commit.</li></ul>
${h3('Front-end', group('EP01', 'Front-end'))}${h3('Back-end', group('EP01', 'Back-end'))}${h3('Comum', group('EP01', 'Comum'))}${h3('Fontes', markdown(section(plans.EP01, 'Fontes')))}`,
    wireframe: wireSection,
    hifi: swaps(part('EP01', 'hifi'), [
      ['<li>O Random Call é do EP02. No EP01, a web usa uma tela provisória.</li>', '<li>O destino da entrada é uma tela provisória.</li>'],
      ['(D18 a D29 e seção 3.5, conflitos)', '(decisões D18 a D29 na seção 9 e conflitos na seção 12)'],
    ]) + frame('hifi'),
    'design-system': part('EP01', 'design-system') + frame('ds'),
    endpoints: fill('EP01', endpoints),
    sequencias: fill('EP01', sequencias),
    modelagem: fill('EP01', modelagem),
    tecnicos: [
      h3('Arquitetura', req('6.1 Arquitetura')),
      h3('Dados', req('6.2 Dados')),
      h3('Rodar no lab', markdown(section(plans.EP01, 'Rodar no lab'))),
      `<details><summary>Decisões e variáveis de ambiente</summary>${swaps(markdown(section(plans.EP01, 'Decisões')), [['Escolha na tarefa A2 com teste', 'Escolha com teste']])}</details>`,
    ].join(''),
    arvore: treeEp01(),
    bdd: swaps(part('EP01', 'bdd'), [['nos contratos (3.2) e nos requisitos (3.5)', 'nas seções 6 e 12']]),
    epico: h3('Objetivo', req('2. Objetivo')) + h3('Escopo', scope) + h3('Pronto quando', req('7. Critério de pronto')),
    negociais: [
      '<ul><li><b>(plano)</b>: requisito que o hi-fi não desenha ou mostra de outra forma.</li></ul>',
      h3('Regras de negócio', req('3. Regras de negócio')),
      h3('Requisitos funcionais', req('4. Requisitos funcionais')),
      h3('Falta desenhar no hi-fi', req('10. Falta desenhar no hi-fi')),
      h3('Conflitos e decisões abertas', req('11. Conflitos e decisões abertas')),
    ].join(''),
    'nao-negociais': [
      h3('Interface e marca', req('5. Interface e marca')),
      h3('Segurança', req('6.4 Segurança')),
      h3('Qualidade', req('6.5 Qualidade').replace('do plano', 'da seção 2')),
      h3('Riscos antes de abrir ao público', req('9. Riscos antes de abrir ao público')),
      h3('Viabilidade e riscos', swaps(markdown(section(plans.EP01, 'Viabilidade e riscos')), [
        ['<li>Viável: a mudança de padrão soma as tarefas A1 a A3.</li>', ''],
        ['a tarefa A1 valida o conjunto antes das funções.', 'valide o conjunto antes das funções.'],
      ])),
    ].join(''),
  }
}
/* tira a linha de tabela que só vale para a execução */
function dropRow(html, text) {
  const row = (html.match(/<tr>[\s\S]*?<\/tr>/g) || []).find((r) => r.includes(text))
  if (!row) throw new Error(`sem linha: ${text}`)
  return html.replace(row, '')
}

function ep02() {
  const plano = part('EP02', 'plano')
  const scope = swaps(block(plano, 'Escopo'), [['<th>Entrega</th>', '']]).replace(/<td>[\d ·]+<\/td><\/tr>/g, '</tr>')
  const endpoints = fill('EP02', part('EP02', 'endpoints'))
  const tecnicos = [
    '<ul><li>A sessão é o JWT de acesso.</li><li>A API é o mesmo monólito NestJS. PostgreSQL guarda só as denúncias.</li></ul>',
    ...['Decisão', 'Escala (10 mil simultâneos)', 'Algoritmo', 'Rápido e com qualidade', 'Banda (TURN)', 'coturn'].map((t) => h3(t, markdown(section(plans.EP02, t)))),
    h3('Rodar no lab', fill('EP02', block(plano, 'Rodar no lab'))),
    h3('Proxy do socket', block(plano, 'Proxy do socket')),
    h3('Rollback', swaps(fill('EP02', block(plano, 'Rollback')), [[' Remover o plano: apagar este arquivo e a linha no índice.', '']])),
  ].join('')
  const requisitos = swaps(part('EP02', 'requisitos'), [['<h3>Objetivo</h3>', '<h3 data-cut>Objetivo</h3>']])
  const objective = requisitos.slice(requisitos.indexOf('<h3 data-cut>'), requisitos.indexOf('<h3>Regras de negócio</h3>')).replace(' data-cut', '')

  return {
    title: 'Random Call',
    arquitetura: fill('EP02', part('EP02', 'arquitetura')),
    praticas: [
      '<ul><li>Siga estas regras em todo código do épico.</li><li>Quebrar uma regra exige motivo escrito no commit.</li></ul>',
      h3('Front-end', `<div class="cols">${['Mídia', 'Cliente', 'Chat'].map((t) => `<div><h4>${t}</h4>${block(part('EP02', 'praticas'), t)}</div>`).join('')}</div>${group('EP02', 'Front-end')}`),
      h3('Back-end', `<div class="cols">${['Sinalização', 'Fila', 'Denúncia, idade e IP'].map((t) => `<div><h4>${t}</h4>${block(part('EP02', 'praticas'), t)}</div>`).join('')}</div>${group('EP02', 'Back-end')}`),
      h3('Comum', `<div class="cols"><div><h4>Testes do Random Call</h4>${block(part('EP02', 'praticas'), 'Testes')}</div></div>${group('EP02', 'Comum')}`),
      h3('Fontes', swaps(block(part('EP02', 'praticas'), 'Fontes'), [['<li>Plano: <code>implementation-plan/EP-02-random-call.md</code>. Base de sessão: documento do EP01.</li>', '']])),
    ].join(''),
    wireframe: wireSection,
    hifi: swaps(part('EP02', 'hifi'), [['A lista está na seção 3.5.', 'A lista está na seção 12.']]) + frame('hifi'),
    'design-system': swaps(part('EP02', 'design-system'), [['<li>Catálogo vivo do código <code>clozzy/web/src/shared/ui</code>. O Random Call ainda não tem tela neste catálogo.</li>', '<li>Catálogo das peças de <code>clozzy/web/src/shared/ui</code> que o épico usa. O Random Call ainda não tem tela neste catálogo.</li>']]) + frame('ds'),
    endpoints,
    sequencias: fill('EP02', part('EP02', 'sequencias')),
    modelagem: swaps(fill('EP02', part('EP02', 'modelagem')), [['PostgreSQL, mesmo schema do EP01.', 'PostgreSQL, schema <code>clozzy</code>.']]),
    tecnicos,
    arvore: treeEp02(),
    bdd: swaps(fill('EP02', part('EP02', 'bdd')), [['nos contratos (3.2)', 'na seção 6']]),
    epico: objective + h3('Escopo', scope) + h3('Pronto quando', '<ul><li>Os BDDs passam.</li><li>As metas p95 são atingidas em homologação e no teste de carga.</li><li>A decisão de IP (<code>all</code> ou <code>relay</code>) está tomada.</li></ul>'),
    negociais: requisitos.slice(requisitos.indexOf('<h3>Regras de negócio</h3>')),
    'nao-negociais': read(here, 'ep02-nao-negociais.html') + h3('Riscos', dropRow(markdown(section(plans.EP02, 'Riscos')), 'TSK-016')),
  }
}

/* ---------- diagramas ---------- */
function renderDiagrams(sources) {
  const page = join(tmp, 'diagramas.html')
  const theme = {
    startOnLoad: false, theme: 'base', securityLevel: 'loose', fontFamily: 'Helvetica, Arial, sans-serif',
    themeVariables: { primaryColor: '#f2f2f2', primaryBorderColor: '#000000', primaryTextColor: '#000000', lineColor: '#444444', actorBkg: '#f2f2f2', actorTextColor: '#000000', actorBorder: '#000000', labelTextColor: '#000000', loopTextColor: '#000000', noteTextColor: '#000000', signalColor: '#222222', signalTextColor: '#000000', noteBkgColor: '#ffffff', noteBorderColor: '#e0005a', labelBoxBkgColor: '#f2f2f2', labelBoxBorderColor: '#000000', fontSize: '14px', fontFamily: 'Helvetica, Arial, sans-serif' },
    sequence: { actorFontFamily: 'Helvetica, Arial, sans-serif', noteFontFamily: 'Helvetica, Arial, sans-serif', messageFontFamily: 'Helvetica, Arial, sans-serif', noteFontSize: 14, messageFontSize: 14, actorFontSize: 14, noteMargin: 14, wrapPadding: 16 },
    flowchart: { nodeSpacing: 60, rankSpacing: 80 },
    class: { nodeSpacing: 80, rankSpacing: 110 },
  }
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><body><script src="${pathToFileURL(mermaidJs)}"></script><script>
const S=${jsonScript(sources)};
(async()=>{mermaid.initialize(${JSON.stringify(theme)});
for(let i=0;i<S.length;i++){const d=document.createElement('template');d.id='out'+i;
try{d.innerHTML=(await mermaid.render('czm'+i,S[i])).svg}catch(e){d.innerHTML='<b>ERRO '+i+': '+e.message+'</b>'}
document.body.append(d)}})();
</script></body>`)
  const dom = execFileSync(chrome, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--virtual-time-budget=60000', '--dump-dom', pathToFileURL(page).href], { encoding: 'utf8', maxBuffer: 64e6, timeout: 180_000, stdio: ['ignore', 'pipe', 'ignore'] })
  return sources.map((_, i) => {
    const m = dom.match(new RegExp(`<template id="out${i}">([\\s\\S]*?)</template>`))
    if (!m || !m[1].startsWith('<svg')) throw new Error(`diagrama ${i} falhou: ${m ? m[1].slice(0, 300) : 'sem saída'}`)
    return m[1]
  })
}
const unescape = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')

/* ---------- montagem ---------- */
const frames = { hifi: prototype(), ds: await designSystem() }
const epics = { EP01: ep01(), EP02: ep02() }
const wires = Object.fromEntries(Object.keys(epics).map((ep) => [ep, wireframe(ep)]))

const sources = []
const templates = Object.entries(epics).map(([ep, data]) => {
  const body = SECTIONS.map(([id, title], i) => {
    const subs = (SUBSECTIONS[id] || []).map(([sub, name], j) => `<h3 class="sub" id="${sub}"><span>${i + 1}.${j + 1}</span>${name}</h3>${data[sub]}`).join('')
    const name = id === 'epico' ? `Épico · ${ep} ${data.title}` : title
    if (data[id] === undefined) throw new Error(`${ep}: falta ${id}`)
    return `<section><h2 id="${id}"><span>${i + 1}</span>${name}</h2>${data[id]}${subs}</section>`
  }).join('\n')
  let html = `<h1>${ep} · ${data.title}</h1>\n${body}`
  html = html.replace(/<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g, (_, src) => `<pre class="mermaid">${src}</pre>`)
  html = html.replace(/<pre class="mermaid">([\s\S]*?)<\/pre>/g, (_, src) => `{{svg:${sources.push(unescape(src.trim())) - 1}}}`)
  const leftover = html.match(/\{\{(?!svg:)[\w-]+[:}][^}]*\}/)
  if (leftover) throw new Error(`marcador sem troca: ${leftover[0]}`)
  return [ep, html]
})
const svgs = renderDiagrams(sources)

const logo = dataUri(join(hifi, 'brand/logo-horizontal-preto-transparente.svg'))
const nav = SECTIONS.flatMap(([id, title], i) => [
  `<a href="#${id}">${i + 1} · ${title}</a>`,
  ...(SUBSECTIONS[id] || []).map(([sub, name], j) => `<a href="#${sub}" class="sub">${i + 1}.${j + 1} · ${name}</a>`),
]).join('')
const options = Object.entries(epics).map(([ep, d]) => `<option value="${ep}">${ep} · ${d.title}</option>`).join('')

const font = (name, file) => `@font-face{font-family:${name};src:url(${dataUri(join(hifi, 'fonts', file))});font-weight:300 900}`
const style = `${font('Gabarito', 'Gabarito-Variable.ttf')}${font('Figtree', 'Figtree-Variable.ttf')}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:#fff;color:#1a1a1a;font:15px/1.55 Figtree,system-ui,sans-serif;display:grid;grid-template-columns:270px minmax(0,1fr)}
aside{position:sticky;top:0;height:100vh;overflow:auto;background:#000;color:#fff;padding:22px 14px;display:flex;flex-direction:column;gap:2px}
aside img{height:28px;align-self:flex-start;margin:0 10px 18px}
aside label{font-weight:700;padding:0 10px 4px}
aside select{font:700 14px Figtree,sans-serif;background:#fff;color:#000;border:0;border-radius:99px;padding:9px 12px;margin:0 4px 18px;cursor:pointer}
aside select:focus-visible{outline:3px solid #e0005a}
aside a{color:#fff;text-decoration:none;padding:6px 10px;border-radius:8px;font-weight:600}
aside a.sub{padding-left:28px;font-weight:400;color:#ccc}aside a:hover,aside a:focus-visible{background:#222;color:#fff}
main{padding:28px clamp(16px,4vw,56px) 80px;max-width:1260px;width:100%}
h1,h2,h3,h4,h5,h6{font-family:Gabarito,system-ui,sans-serif;color:#000;line-height:1.2}h1{font-size:36px;margin:0}
h2{font-size:28px;margin:56px 0 16px;padding-top:20px;border-top:3px solid #000;scroll-margin-top:12px}h2 span,h3.sub span{color:#e0005a;margin-right:12px}
h3{font-size:20px;margin:32px 0 10px}h3.sub{font-size:24px;margin-top:44px;scroll-margin-top:12px}h4{font-size:16px;margin:22px 0 8px}h5,h6{font-size:15px;margin:18px 0 6px}
table{border-collapse:collapse;width:100%;margin:12px 0;display:block;overflow-x:auto}
th,td{border:1px solid #e0e0e0;padding:7px 10px;text-align:left;vertical-align:top}th{background:#f2f2f2;font-weight:700}
code{font:13px ui-monospace,Menlo,monospace;background:#f2f2f2;padding:1px 5px;border-radius:5px;overflow-wrap:anywhere}
.rotas code{white-space:nowrap}
pre{background:#f2f2f2;border-radius:10px;padding:14px 16px;overflow-x:auto}pre code{background:none;padding:0;overflow-wrap:normal}
em{font-style:normal;font-weight:700;color:#e0005a;white-space:nowrap}
ins,mark,del{text-decoration:none;background:none;font-weight:700}ins{color:#13803a}mark{color:#7c48c4}del{color:#e0005a}
.arvore pre{line-height:1.35}
h4 code{font-size:16px;font-weight:700}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:0 18px}.cols>*{min-width:0}.cols h4{margin-bottom:0}
.diagrama{border:1px solid #e0e0e0;border-radius:10px;padding:16px;overflow-x:auto;text-align:center}.diagrama svg{height:auto}
details{margin:20px 0;border:1px solid #e0e0e0;border-radius:10px;padding:10px 16px}summary{cursor:pointer;font-weight:700}
.quadro{margin:16px 0 0}.quadro iframe{display:block;width:100%;height:min(86vh,900px);border:1px solid #000;border-radius:12px;background:#000}
.quadro button{display:block;margin:0 0 8px auto;font:700 13px Figtree,sans-serif;background:#000;color:#fff;border:0;border-radius:99px;padding:8px 16px;cursor:pointer}
@media (max-width:860px){body{display:block}aside{position:static;height:auto}}
@media print{body{display:block}aside,.quadro{display:none}h2{break-before:page}.diagrama,tr{break-inside:avoid}}`

const wireStyle = `${wireCss}
:host{display:block;background:#fff}
.cards{display:flex;flex-direction:column;gap:20px}.cards .card{width:auto;max-width:none;overflow-x:auto}.cards .views{display:flex;gap:20px;align-items:flex-start;overflow-x:auto}`

const script = `const FRAMES=${jsonScript(frames)};
const WIRES=${jsonScript(wires)};
const WIRE_CSS=${jsonScript(wireStyle)};
const TITLES={hifi:'Protótipo hi-fi',ds:'Design system'};
const main=document.querySelector('main'),select=document.getElementById('ep');
/* só o épico escolhido existe na página: os outros ficam guardados nos <template> */
function show(ep){
  select.value=ep;
  main.replaceChildren(document.getElementById('tpl-'+ep).content.cloneNode(true));
  main.querySelectorAll('[data-frame]').forEach((box)=>{
    const kind=box.dataset.frame,f=document.createElement('iframe');
    f.title=TITLES[kind]+' '+ep;f.loading='lazy';f.allow='fullscreen';
    f.srcdoc=FRAMES[kind].replaceAll('__EPIC__',ep).replaceAll('__epic__',ep.toLowerCase());
    box.append(f);
  });
  main.querySelectorAll('[data-wire]').forEach((box)=>{box.attachShadow({mode:'open'}).innerHTML='<style>'+WIRE_CSS+'</style><div class="cards">'+WIRES[ep]+'</div>'});
  document.title='Clozzy · Documento técnico · '+ep;
}
const saved=()=>{try{return localStorage.getItem('cz-doc-ep')}catch(e){return null}};
function start(){
  const asked=(new URLSearchParams(location.search).get('ep')||saved()||'').toUpperCase();
  show(document.getElementById('tpl-'+asked)?asked:select.options[0].value);
  if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
select.addEventListener('change',()=>{
  const ep=select.value;show(ep);scrollTo(0,0);
  try{localStorage.setItem('cz-doc-ep',ep)}catch(e){}
  try{const u=new URL(location.href);u.searchParams.set('ep',ep);u.hash='';history.replaceState(null,'',u)}catch(e){}
});
document.addEventListener('click',(e)=>{const b=e.target.closest('[data-full]');if(b)b.nextElementSibling.requestFullscreen()});
addEventListener('beforeprint',()=>document.querySelectorAll('details').forEach((d)=>{d.open=true}));
start();`

const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Clozzy · Documento técnico</title><style>${style}</style></head>
<body><aside><img src="${logo}" alt="Clozzy"><label for="ep">Épico</label><select id="ep">${options}</select><nav aria-label="Índice" style="display:contents">${nav}</nav></aside><main></main>
${templates.map(([ep, t]) => `<template id="tpl-${ep}">${t.replace(/\{\{svg:(\d+)\}\}/g, (_, i) => `<div class="diagrama">${svgs[i]}</div>`)}</template>`).join('\n')}
<script>${inlineScript(script)}</script></body></html>
`
writeFileSync(join(here, 'clozzy-documento-tecnico.html'), html)
rmSync(tmp, { recursive: true, force: true })
console.log(`clozzy-documento-tecnico.html · ${(html.length / 1e6).toFixed(1)} MB · ${svgs.length} diagramas`)
