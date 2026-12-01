// Gera clozzy-documento-tecnico.html: documento único, offline, com filtro por épico.
// A ordem das seções (STRUCTURE) é o padrão dos épicos completos: o build falha se um épico completo não preencher uma delas.
// Épico com `sectionsOnly: true` (rascunho) pode declarar só Visão (contexto/objetivo); as demais seções somem do miolo.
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
  EP03: read(root, 'implementation-plan/EP-03-pessoas-proximas.md'),
  EP04: read(root, 'implementation-plan/EP-04-deteccao-facial.md'),
  EP05: read(root, 'implementation-plan/EP-05-curtir.md'),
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
const h4 = (title, html) => `<h4>${title}</h4>${html}`
/* desce um nível os títulos que vêm das páginas dos épicos */
const demote = (html) => html.replace(/<(\/?)h([345])\b/g, (_, slash, n) => `<${slash}h${Number(n) + 1}`)
/* conteúdo anterior ao primeiro <h3> */
const intro = (html) => html.slice(0, html.indexOf('<h3>'))
const columnsOf = (items) => `<div class="cols">${items.map(([title, html]) => `<div>${h4(title, html)}</div>`).join('')}</div>`
const keep = (html, test) => html.replace(/<li>[\s\S]*?<\/li>\s*/g, (li) => (test(li) ? li : ''))
/* trecho de um arquivo de conteúdo próprio do documento */
function own(file, id) {
  const m = read(here, file).match(new RegExp(`<section id="${id}">([\\s\\S]*?)</section>`))
  if (!m) throw new Error(`${file}: sem seção ${id}`)
  return m[1]
}
const fill = (ep, html) => html
  .replace(/\{\{mermaid-plano:([^}]+)\}\}/g, (_, t) => mermaidOf(plans[ep], t))
  .replace(/\{\{plano:([^}]+)\}\}/g, (_, t) => markdown(section(plans[ep], t)))

/* ---------- boas práticas ---------- */
const COMMON = ['Escrita de código', 'Nomes', 'TypeScript', 'Testes', 'CI (GitHub Actions)', 'Dependências (npm)', 'Git']
const EP01_PRACTICES = {
  front: ['Componentes React', 'Estado', 'TanStack Query', 'React Router', 'Estilo (CSS)', 'Acessibilidade', 'Desempenho web', 'Segurança no navegador', ...COMMON],
  back: ['NestJS', 'Contratos REST e validação', 'Erros e logs', 'Segurança da API', 'Imagem e armazenamento', 'TypeORM', 'PostgreSQL', 'Docker Compose', ...COMMON],
}
/* em "Testes", o prefixo da regra diz de que lado ela é */
const OTHER_SIDE = { front: /^- API:.*\n/gm, back: /^- (?:Web|E2E):.*\n/gm }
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
function practice(ep, side, title) {
  let md = `${section(plans.EP01, title)}\n`
  if (title === 'Testes') md = md.replace(OTHER_SIDE[side], '')
  if (ep !== 'EP01') md = (ONLY_EP01[title] || []).reduce((t, [from, to]) => (title === 'Testes' && !t.includes(from) ? t : swap(t, from, to ?? '')), md)
  return [title, markdown(md)]
}
const practices = (ep, side, own = []) => `<ul><li>Siga estas regras em todo código do épico.</li><li>Quebrar uma regra exige motivo escrito no commit.</li></ul>${columnsOf([...own, ...EP01_PRACTICES[side].map((t) => practice(ep, side, t))])}`

/* ---------- a conta simplificada não mostra nada do Random Call ---------- */
/* trocas nas telas do EP01 (hi-fi, wireframe e design system); a ordem importa */
const HOME_TEXT = [
  ['Abrindo o Random Call…', 'Abrindo o Clozzy…'],
  ['Random Call até o EP02', 'Tela inicial'],
  ['Voltar ao Random Call', 'Voltar à tela inicial'],
  ['volta ao Random Call', 'volta à tela inicial'],
  ['direto no Random Call', 'direto na tela inicial'],
  ['Abre Random Call', 'Abre a tela inicial'],
  [' A chamada fica sempre escura.', ''],
  ['Lugar do Random Call', 'Tela inicial'],
  ['Random Call', 'Início'],
]
const withoutCall = (text) => HOME_TEXT.reduce((t, [from, to]) => t.replaceAll(from, to), text)
const HOME_ICON = '<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5"/>'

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
  /* as telas do catálogo são todas do EP01 */
  for (const text of ['Abrindo o Random Call…', 'A chamada fica sempre escura.']) if (!js.includes(text)) throw new Error(`design system mudou: ${text}`)
  js = withoutCall(js)
  for (const f of readdirSync(join(web, 'public/brand'))) js = js.replaceAll(`/brand/${f}`, dataUri(join(web, 'public/brand', f)))
  let html = read(out, 'design-system.html')
    .replace(/<script type="module"[^>]*><\/script>/g, '')
    .replace(/<link rel="(stylesheet|icon|modulepreload)"[^>]*>/g, '')
  /* fora do EP01: só as peças que o épico usa, sem as telas da conta */
  const scope = `const EPIC='__EPIC__';
if(EPIC==='EP01'){
/* o menu da tela inicial não usa o ícone de sorteio */
new MutationObserver(()=>{
document.querySelectorAll('nav a,nav button').forEach((x)=>{const s=x.querySelector('svg');if(s&&x.textContent.trim()==='Início'&&!s.dataset.home){s.dataset.home='1';s.innerHTML='${HOME_ICON}'}});
}).observe(document.documentElement,{childList:true,subtree:true});
}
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
const HOME_TEXT=${JSON.stringify(HOME_TEXT)};
const withoutCall=(text)=>HOME_TEXT.reduce((t,[from,to])=>t.replaceAll(from,to),text);
const withAssets=(html)=>(EPIC==='EP01'?withoutCall(html):html).replace(/(?:brand|img)\\/[\\w-]+\\.(?:svg|jpg)/g,(m)=>ASSETS[m]||m);
const WF={on:()=>false};
/* no EP01 o destino da entrada é uma tela provisória: as telas do épico seguinte ficam fora */
function placeholderHome(){
  /* menu, descrição e funções sem o Random Call */
  ICONS.home='${HOME_ICON}';
  [MENU,MENU_ENTRADA,TABS].forEach((list)=>list.forEach((item)=>{if(item[0]==='Random Call'){item[0]='Início';item[1]='home';}}));
  RAIL.ep02f01='Início';
  EPS[0].d=withoutCall(EPS[0].d);
  EPS[0].s.forEach((s)=>{const funcs=s[3].filter((f)=>f!=='A chamada fica sempre escura').map(withoutCall);s[3].splice(0,s[3].length,...funcs);});
  const html='<div class="body center">'+title('Início','Tela provisória.')+btn('Configurações',go('ep01f02'),'primary')+'</div>';
  MOBILE.ep02f01=SCREENS.ep02f01={html,cls:''};
  META.ep02f01={...META.ep02f01,name:'Tela provisória',funcs:['Botão Configurações'],ep:EPS[0],p:['comum'],code:''};
  ORDER.splice(ORDER.indexOf('ep02f01'),1);
  /* Denunciados é do EP02: sai das Configurações do EP01 */
  SCREENS.ep01f02.html=SCREENS.ep01f02.html.replace(/<div class="row [^>]*data-go="ep02f07"[\\s\\S]*?<\\/div>/,'');
}
/* dentro de um iframe srcdoc o endereço não pode mudar */
{const r=history.replaceState.bind(history);history.replaceState=(...a)=>{try{r(...a)}catch(e){}};}`

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Clozzy · hi-fi __EPIC__</title><style>${css}\n${only}</style></head><body>${body}${[boot, ...scripts].map((s) => `<script>${inlineScript(s)}</script>`).join('')}</body></html>`
}

/* ---------- wireframe (cartões do épico) ---------- */
const wirePage = read(docs, 'wireframes/completo.html')
const wireCss = wirePage.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/^body\{/gm, ':host{')
function wireframe(ep) {
  /* EP04 Detecção facial: ids ep04df## (Random Like permanece ep04f## nos arquivos) */
  const re = ep === 'EP04'
    ? /<article class="card[^"]*" id="ep04df\d\d"[\s\S]*?<\/article>/g
    : new RegExp(`<article class="card[^"]*" id="${ep.toLowerCase()}f\\d\\d"[\\s\\S]*?</article>`, 'g')
  const cards = [...wirePage.matchAll(re)].map((m) => m[0])
  if (!cards.length) throw new Error(`sem wireframe: ${ep}`)
  let html = cards.join('')
  if (ep === 'EP01') {
    const drop = (re) => {
      if (!re.test(html)) throw new Error(`wireframe mudou: ${re}`)
      html = html.replace(re, '')
    }
    drop(/<li>A chamada fica sempre escura<\/li>/g)
    drop(/<div class="muted">a chamada fica sempre escura<\/div>/g)
    drop(/<div class="rail-item(?: on)?">(?:Random Like|Feed|Shorts|Lives|Explorar|\+|Direct)<\/div>/g)
    drop(/<div class="list-row"><div class="grow">(?:completar cadastro|notificações|denunciados)<\/div>(?:(?!<div class="list-row">)[\s\S])*?›<\/(?:a|div)><\/div>/g)
    drop(/<li>Foto sem anel: ainda não há stories<\/li>/g)
    drop(/<div class="btn[^"]*"[^>]*>compartilhar<\/div>/g)
  }
  if (ep === 'EP01') html = withoutCall(html)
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
function treeEp01(app) {
  const files = new Map(execFileSync('git', ['ls-tree', '-r', '--name-only', CODE_REF, '.'], { cwd: root, encoding: 'utf8' })
    .split('\n').filter((f) => f.startsWith(`${app}/`) && !hidden.test(f)).map((f) => [f.slice(app.length + 1), '']))
  if (!files.size) throw new Error(`sem arquivos de ${app} em ${CODE_REF}`)
  for (const [mark, list] of Object.entries(EP01_PENDING[app])) {
    for (const f of list) {
      if ((mark === '+') === files.has(f)) throw new Error(`árvore desatualizada: ${mark} ${app}/${f}`)
      files.set(f, mark)
    }
  }
  const pending = app === 'api'
    ? '<li>Esse código usa cookie e envelope. O plano atual troca: <ins>+ criar</ins> · <del>− remover</del>.</li>'
    : '<li>Esse código usa cookie e envelope.</li>'
  return `<ul>
<li>Base: código do EP01 no commit <code>${CODE_REF}</code>.</li>
${pending}
<li>Os arquivos de sessão e de contrato mudam por dentro (JWT, sem envelope).</li>
<li>Ocultos: <code>*.module.css</code>, SVG e <code>package-lock.json</code>.</li>
</ul>${columns([[`clozzy/${app}`, renderTree([...files])]])}`
}

const call = (...names) => names.map((n) => `src/features/random-call/${n}`)
const EP02_FILES = {
  'clozzy/api': {
    '+': ['src/random-call/random-call.module.ts', 'src/random-call/random-call.gateway.ts', 'src/random-call/matchmaking.service.ts', 'src/random-call/matchmaking.service.spec.ts', 'src/random-call/match-registry.ts', 'src/random-call/ice.service.ts', 'src/random-call/reports.controller.ts', 'src/random-call/reports.service.ts', 'src/random-call/report.entity.ts', 'src/random-call/dto/create-report.dto.ts', 'src/database/migrations/<ts>-ep02-random-call-reports.ts', 'test/bdd/ep-02.e2e-spec.ts'],
    '~': ['.env.example', 'package.json', 'src/app.module.ts', 'src/common/configure-app.ts', 'src/common/env.ts'],
  },
  'clozzy/web': {
    '+': ['playwright.config.ts', 'e2e/ep-02-random-call.spec.ts', ...call('useRandomCall.ts', 'useLocalMedia.ts', 'signaling.ts', 'peer.ts', 'RandomCallScreen.tsx', 'RandomCallScreen.test.tsx', 'PermissionCard.tsx', 'VideoStage.tsx', 'SelfPip.tsx', 'CallHeader.tsx', 'CallControls.tsx', 'SessionChat.tsx', 'PlusMenu.tsx', 'ReportPhoto.tsx', 'shutterSound.ts', 'CallMenu.tsx', 'ReportsScreen.tsx', 'ReportsScreen.test.tsx', 'ReportsView.tsx', 'reports.ts')],
    '~': ['package.json', 'src/app/AppShell.tsx', 'src/app/routes.tsx'],
  },
  'clozzy/deploy': { '+': ['turnserver.conf'], '~': ['nginx-clozzy.conf'] },
}
const treeEp02 = (names, dependencies) => `<ul>
<li>Arquivos do épico: <ins>+ criar</ins> · <mark>~ alterar</mark>.</li>
<li>Dependências novas: ${dependencies}.</li>
</ul>${columns(names.map((name) => [name, renderTree(Object.entries(EP02_FILES[name]).flatMap(([mark, list]) => list.map((f) => [f, mark])))]))}`

/* ---------- ordem padrão do documento: vale para todos os épicos ---------- */
const STRUCTURE = [
  ['visao', 'Visão do projeto', [
    ['contexto', 'Contexto'],
    ['objetivo', 'Objetivo'],
  ]],
  ['requisitos', 'Requisitos funcionais e não funcionais', [
    ['funcionais', 'Requisitos funcionais'],
    ['nao-funcionais', 'Requisitos não funcionais'],
    ['bdd', 'BDD'],
  ]],
  ['prototipo', 'Protótipo', [
    ['wireframe', 'Wireframe'],
    ['hifi', 'Protótipo de alta fidelidade'],
    ['design-system', 'Design system'],
  ]],
  ['frontend', 'Arquitetura Frontend', [
    ['front-stack', 'Stack'],
    ['front-tecnicos', 'Requisitos técnicos'],
    ['front-modulos', 'Módulos'],
    ['front-classes', 'Diagrama de classes'],
    ['front-arvore', 'Árvore de arquivos'],
    ['front-praticas', 'Boas práticas'],
  ]],
  ['backend', 'Arquitetura Backend', [
    ['back-stack', 'Stack'],
    ['back-componentes', 'Diagrama de componentes'],
    ['back-tecnicos', 'Requisitos técnicos'],
    ['back-endpoints', 'Endpoints e contratos'],
    ['back-modulos', 'Módulos'],
    ['back-modelagem', 'Modelagem de dados', [
      ['back-dados-classes', 'Diagrama de classes'],
      ['back-dados-dicionario', 'Dicionário'],
    ]],
    ['back-classes', 'Diagrama de classes'],
    ['back-sequencias', 'Diagramas de sequência'],
    ['back-arvore', 'Árvore de arquivos'],
    ['back-praticas', 'Boas práticas'],
  ]],
]
/* ---------- versões: um histórico só, do produto inteiro (fora do filtro por épico) ---------- */
const changelog = read(here, 'changelog.md')
const version = changelog.match(/^## (\d+\.\d+\.\d+)/m)?.[1]
if (!version || !changelog.includes(`Versão atual: **${version}**`)) throw new Error('changelog sem versão atual no topo')
for (const app of ['web', 'api']) {
  const found = JSON.parse(read(root, 'src', app, 'package.json')).version
  if (found !== version) throw new Error(`src/${app}/package.json está em ${found}; o changelog está em ${version}`)
}

/* lista plana: [id, título, número, nível] */
const flatten = (nodes, prefix = '', level = 0) => nodes.flatMap(([id, title, children], i) => {
  const number = `${prefix}${i + 1}`
  return [[id, title, number, level], ...flatten(children || [], `${number}.`, level + 1)]
})
const OUTLINE = flatten(STRUCTURE)
/* número de uma seção, para as referências no texto */
const ref = (id) => {
  const found = OUTLINE.find(([key]) => key === id)
  if (!found) throw new Error(`seção desconhecida: ${id}`)
  return found[2]
}

/* sem a marca (plano) e sem a numeração da fonte, que confunde com a do documento */
const req = (title) => markdown(section(requirements, title).replaceAll(' **(plano)**', '').replace(/^(#+) \d+\.\d+ /gm, '$1 '), 2)
const wireSection = '<ul><li>Um cartão por função: celular e navegador.</li><li>A navegação fica no hi-fi.</li></ul><div data-wire></div>'
const frame = (kind) => `<figure class="quadro" data-frame="${kind}"><button type="button" data-full>Tela cheia</button></figure>`

/* regras com identificador (RT-01, D1): só as do lado pedido */
function pickRules(md, ids) {
  return ids.map((id) => {
    const line = md.split('\n').find((l) => l.startsWith(`- **${id}** `))
    if (!line) throw new Error(`sem regra ${id}`)
    return line
  }).join('\n')
}
const range = (prefix, ...numbers) => numbers.map((n) => `${prefix}${n}`)
/* decisões do plano do EP01 por lado; algumas valem nos dois */
const FRONT_DECISIONS = range('D', 3, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 25, 26, 27, 28, 29, 30, 31, 34, 35)
const BACK_DECISIONS = range('D', 1, 2, 3, 4, 5, 6, 7, 8, 9, 23, 24, 25, 30, 31, 32, 33, 36)

function ep01() {
  const plan = plans.EP01
  const arch = part('EP01', 'arquitetura')
  const model = part('EP01', 'modelagem')
  const stack = section(plan, 'Stack')
  const endpoints = part('EP01', 'endpoints')
    .replace('<th>Erros</th><th>Estado</th>', '<th>Erros</th>')
    .replace(/<td><em>[^<]*<\/em><\/td><\/tr>/g, '</tr>')
    .replace('<ul><li><em>migrar</em>: a rota existe no código, no padrão antigo, e muda na tarefa A3.</li></ul>', '')
  if (/<th>Estado<\/th>|<em>(migrar|TSK)/.test(endpoints)) throw new Error('coluna de estado não saiu')
  const clientRules = endpoints.indexOf('<h3>Regras do cliente</h3>')
  if (clientRules < 0) throw new Error('sem regras do cliente')

  const decisions = section(plan, 'Decisões')
  const lost = [...decisions.matchAll(/^- \*\*(D\d+)\*\*/gm)].map((m) => m[1]).filter((d) => !FRONT_DECISIONS.includes(d) && !BACK_DECISIONS.includes(d))
  if (lost.length) throw new Error(`decisão sem lado: ${lost}`)
  const decided = (ids) => swaps(markdown(pickRules(decisions, ids)), ids.includes('D4') ? [['Escolha na tarefa A2 com teste', 'Escolha com teste']] : [])

  const lab = section(plan, 'Rodar no lab')
  const commands = lab.match(/```bash\n([\s\S]*?)```/)[1].trim().split('\n\n')
  if (commands.length !== 2) throw new Error('o bloco do lab mudou')
  const shell = (code) => markdown(`\`\`\`bash\n${code}\n\`\`\``)
  const architecture = section(requirements, '6.1 Arquitetura')
  const sources = markdown(section(plan, 'Fontes'))

  return {
    title: 'Conta simplificada',
    visao: '',
    contexto: own('ep01-visao.html', 'contexto'),
    objetivo: req('2. Objetivo'),
    requisitos: '',
    funcionais: [
      req('4. Requisitos funcionais').replace(/<(\/?)h5\b/g, '<$1h4'),
      h4('Regras de negócio', req('3. Regras de negócio')),
      h4('Falta desenhar no hi-fi', req('10. Falta desenhar no hi-fi')),
      h4('Conflitos e decisões abertas', req('11. Conflitos e decisões abertas')),
    ].join(''),
    'nao-funcionais': [
      h4('Interface e marca', req('5. Interface e marca')),
      h4('Segurança', req('6.4 Segurança')),
      h4('Qualidade', swap(req('6.5 Qualidade'), 'do plano', `das seções ${ref('front-praticas')} e ${ref('back-praticas')}`)),
    ].join(''),
    bdd: demote(swaps(part('EP01', 'bdd'), [['nos contratos (3.2) e nos requisitos (3.5)', `nas seções ${ref('funcionais')} e ${ref('back-endpoints')}`]])),

    prototipo: '',
    wireframe: wireSection,
    hifi: swaps(part('EP01', 'hifi'), [
      ['(D18 a D29 e seção 3.5, conflitos)', `(decisões D18 a D29 na seção ${ref('front-tecnicos')} e conflitos na seção ${ref('funcionais')})`],
    ]) + frame('hifi'),
    'design-system': part('EP01', 'design-system') + frame('ds'),

    frontend: '',
    'front-stack': markdown(section(stack, 'Web'), 2),
    'front-tecnicos': [
      h4('Arquitetura', markdown(pickRules(architecture, ['RT-01', 'RT-06']))),
      h4('Regras do cliente', endpoints.slice(clientRules).replace('<h3>Regras do cliente</h3>', '')),
      h4('Armazenamento no navegador', block(model, 'No navegador')),
      h4('Rodar no lab', shell(commands[1]) + markdown(lab.slice(lab.lastIndexOf('```') + 3).trim())),
      h4('Decisões', decided(FRONT_DECISIONS)),
    ].join(''),
    'front-modulos': fill('EP01', demote(block(arch, 'Camadas da web'))) + own('ep01-frontend.html', 'modulos'),
    'front-arvore': treeEp01('web'),
    'front-classes': own('ep01-frontend.html', 'classes'),
    'front-praticas': practices('EP01', 'front') + h4('Fontes', keep(sources, (li) => /WebKit|React Router|Node\.js|npm 12/.test(li))),

    backend: '',
    'back-stack': markdown(section(stack, 'API'), 2) + h4('Dados e infra', markdown(section(stack, 'Dados e infra'))),
    'back-componentes': fill('EP01', block(arch, 'Contêineres')),
    'back-modelagem': intro(model),
    'back-dados-classes': block(model, 'Diagrama de classes do banco'),
    'back-dados-dicionario': fill('EP01', block(model, 'Dicionário'))
      + `<details><summary>DDL, consultas e regras de dados</summary>${['DDL', 'Consultas críticas e índices', 'Regras de dados por função'].map((t) => h4(t, demote(fill('EP01', block(model, t))))).join('')}</details>`,
    'back-modulos': block(arch, 'Módulos da API'),
    'back-classes': fill('EP01', block(arch, 'Classes da API')),
    'back-endpoints': demote(fill('EP01', endpoints.slice(0, clientRules))),
    'back-sequencias': demote(fill('EP01', part('EP01', 'sequencias').replaceAll(' (TSK-017)', '').replaceAll(' (TSK-018)', ''))),
    'back-tecnicos': [
      h4('Arquitetura', markdown(pickRules(architecture, range('RT-', '02', '03', '04', '05', '06')))),
      h4('Dados', req('6.2 Dados')),
      h4('Rodar no lab', shell(commands[0])),
      h4('Decisões', decided(BACK_DECISIONS)),
      h4('Variáveis de ambiente', keep(markdown(section(plan, 'Ambiente')), (li) => !li.includes('VITE_'))),
    ].join(''),
    'back-arvore': treeEp01('api'),
    'back-praticas': practices('EP01', 'back') + h4('Fontes', keep(sources, (li) => !/WebKit|React Router|npm 12/.test(li))),
  }
}

/* nas páginas do épico: os blocos "F0n" sobem; regras de negócio e conflitos vêm depois */
function functionsFirst(html) {
  const blocks = html.split(/(?=<h3>)/).filter((b) => b.trim())
  const isFunction = (b) => /^<h3>F\d\d/.test(b)
  if (!blocks.some(isFunction)) throw new Error('sem requisitos funcionais')
  return [...blocks.filter(isFunction), ...blocks.filter((b) => !isFunction(b))].join('')
}

function ep02() {
  const plan = plans.EP02
  const page = part('EP02', 'plano')
  const arch = part('EP02', 'arquitetura')
  const model = part('EP02', 'modelagem')
  const best = part('EP02', 'praticas')
  const endpoints = fill('EP02', part('EP02', 'endpoints'))
  const clientRules = endpoints.indexOf('<h3>Regras do cliente</h3>')
  if (clientRules < 0) throw new Error('sem regras do cliente')
  const requisitos = part('EP02', 'requisitos')
  const rules = requisitos.indexOf('<h3>Regras de negócio</h3>')
  if (rules < 0) throw new Error('sem regras de negócio')

  const components = section(plan, 'Componentes')
  const webTable = components.slice(components.indexOf('**Web**'), components.indexOf('```text')).replace(/^\*\*Web\*\*.*\n/, '')
  const usage = section(plan, 'Como utilizar')
  const fence = (lang) => {
    const m = usage.match(new RegExp(`\`\`\`${lang}\\n[\\s\\S]*?\`\`\``))
    if (!m) throw new Error(`sem bloco ${lang} em Como utilizar`)
    return markdown(m[0])
  }
  const labPage = block(page, 'Rodar no lab').replace('{{plano:Como utilizar}}', '')
  const plain = (title) => markdown(section(plan, title).replace(/```mermaid\n[\s\S]*?```/g, ''), 2)

  /* o banco guarda só as tabelas: a memória do processo fica no diagrama de classes da API */
  const memory = /\s*class Match(?:Queue|Registry) \{[\s\S]*?\}/g
  const dbDiagram = block(model, 'Diagrama')
  if ((dbDiagram.match(memory) || []).length !== 2) throw new Error('o diagrama de dados mudou')

  const practiceBlocks = (titles) => titles.map((t) => [t, block(best, t)])
  const tests = block(best, 'Testes')
  const sources = swaps(block(best, 'Fontes'), [['<li>Plano: <code>implementation-plan/EP-02-random-call.md</code>. Base de sessão: documento do EP01.</li>', '']])

  return {
    title: 'Random Call',
    visao: '',
    contexto: own('ep02-visao.html', 'contexto'),
    objetivo: swap(requisitos.slice(0, rules), '<h3>Objetivo</h3>', ''),
    requisitos: '',
    funcionais: demote(functionsFirst(requisitos.slice(rules))),
    'nao-funcionais': read(here, 'ep02-nao-negociais.html'),
    bdd: demote(swaps(fill('EP02', part('EP02', 'bdd')), [['nos contratos (3.2)', `na seção ${ref('back-endpoints')}`]])),

    prototipo: '',
    wireframe: wireSection,
    hifi: swaps(part('EP02', 'hifi'), [['A lista está na seção 3.5.', `A lista está na seção ${ref('funcionais')}.`]]) + frame('hifi'),
    'design-system': swaps(part('EP02', 'design-system'), [['<li>Catálogo vivo do código <code>clozzy/web/src/shared/ui</code>. O Random Call ainda não tem tela neste catálogo.</li>', '<li>Catálogo das peças de <code>clozzy/web/src/shared/ui</code> que o épico usa. O Random Call ainda não tem tela neste catálogo.</li>']]) + frame('ds'),

    frontend: '',
    'front-stack': own('ep02-frontend.html', 'stack'),
    'front-tecnicos': [
      h4('Regras do cliente', endpoints.slice(clientRules).replace('<h3>Regras do cliente</h3>', '')),
      h4('Rápido e com qualidade', plain('Rápido e com qualidade')),
      h4('Armazenamento no navegador', block(model, 'No navegador')),
      h4('Rodar no lab', keep(labPage, (li) => !li.includes('lab do EP01')) + fence('ts')),
    ].join(''),
    'front-modulos': demote(block(arch, 'Camadas da web')) + h4('Componentes', markdown(webTable)),
    'front-arvore': treeEp02(['clozzy/web'], '<code>socket.io-client</code>'),
    'front-classes': own('ep02-frontend.html', 'classes'),
    'front-praticas': practices('EP02', 'front', [...practiceBlocks(['Mídia', 'Cliente', 'Chat']), ['Testes do Random Call', keep(tests, (li) => li.includes('Playwright'))]])
      + h4('Fontes', keep(sources, (li) => /MDN|Socket\.IO/.test(li))),

    backend: '',
    'back-stack': own('ep02-backend.html', 'stack'),
    'back-componentes': `<pre class="mermaid">${mermaidOf(plan, 'Decisão')}</pre>`,
    'back-modelagem': intro(model),
    'back-dados-classes': dbDiagram.replace(memory, ''),
    'back-dados-dicionario': block(model, 'Dicionário')
      + ['Memória do processo', 'Consulta da exclusão'].map((t) => h4(t, block(model, t))).join(''),
    'back-modulos': block(arch, 'Módulos da API').replace('{{plano:Componentes}}', ''),
    'back-classes': own('ep02-backend.html', 'classes'),
    'back-endpoints': demote(endpoints.slice(0, clientRules)),
    'back-sequencias': demote(fill('EP02', part('EP02', 'sequencias'))),
    'back-tecnicos': [
      ...['Decisão', 'Escala (10 mil simultâneos)', 'Algoritmo', 'Banda (TURN)', 'coturn'].map((t) => h4(t, plain(t))),
      h4('Proxy do socket', block(page, 'Proxy do socket')),
      h4('Rodar no lab', keep(labPage, (li) => li.includes('lab do EP01')) + fence('bash')),
      h4('Rollback', swaps(fill('EP02', block(page, 'Rollback')), [[' Remover o plano: apagar este arquivo e a linha no índice.', '']])),
    ].join(''),
    'back-arvore': treeEp02(['clozzy/api', 'clozzy/deploy'], '<code>@nestjs/websockets</code>, <code>@nestjs/platform-socket.io</code> e <code>socket.io</code>'),
    'back-praticas': practices('EP02', 'back', [...practiceBlocks(['Sinalização', 'Fila', 'Denúncia, idade e IP']), ['Testes do Random Call', keep(tests, (li) => !li.includes('Playwright'))]])
      + h4('Fontes', keep(sources, (li) => !li.includes('MDN'))),
  }
}

/* EP03: visão + plano (sem wireframe/hi-fi/DS/classes ainda). Direct permanece ex-EP03 nos wireframes. */
function ep03() {
  return {
    title: 'Pessoas próximas',
    sectionsOnly: true,
    visao: '',
    contexto: own('ep03-visao.html', 'contexto'),
    objetivo: own('ep03-visao.html', 'objetivo'),
    requisitos: '',
    funcionais: own('ep03-requisitos.html', 'funcionais'),
    'nao-funcionais': own('ep03-requisitos.html', 'nao-funcionais'),
    bdd: own('ep03-requisitos.html', 'bdd'),
    frontend: '',
    'front-stack': own('ep03-front.html', 'stack'),
    'front-tecnicos': own('ep03-front.html', 'tecnicos'),
    'front-modulos': own('ep03-front.html', 'modulos'),
    'front-arvore': own('ep03-front.html', 'arvore'),
    'front-praticas': own('ep03-front.html', 'praticas'),
    backend: '',
    'back-stack': own('ep03-back.html', 'stack'),
    'back-componentes': own('ep03-back.html', 'componentes'),
    'back-tecnicos': own('ep03-back.html', 'tecnicos') + h4('Algoritmo', markdown(section(plans.EP03, 'Algoritmo'))) + h4('Decisão', markdown(section(plans.EP03, 'Decisão'))) + h4('Rollback', markdown(section(plans.EP03, 'Rollback'))),
    'back-endpoints': own('ep03-back.html', 'endpoints') + h4('Contrato', markdown(section(plans.EP03, 'Contrato'))),
    'back-modulos': own('ep03-back.html', 'modulos'),
    'back-sequencias': own('ep03-back.html', 'sequencias'),
    'back-arvore': own('ep03-back.html', 'arvore'),
    'back-praticas': own('ep03-back.html', 'praticas'),
  }
}

/* EP04: visão + plano + wireframe (gate facial). Sem hi-fi/DS/classes ainda. */
function ep04() {
  return {
    title: 'Detecção facial',
    sectionsOnly: true,
    visao: '',
    contexto: own('ep04-visao.html', 'contexto'),
    objetivo: own('ep04-visao.html', 'objetivo'),
    requisitos: '',
    funcionais: own('ep04-requisitos.html', 'funcionais'),
    'nao-funcionais': own('ep04-requisitos.html', 'nao-funcionais'),
    bdd: own('ep04-requisitos.html', 'bdd'),
    prototipo: '',
    wireframe: wireSection,
    frontend: '',
    'front-stack': own('ep04-front.html', 'stack'),
    'front-tecnicos': own('ep04-front.html', 'tecnicos') + h4('Decisão', markdown(section(plans.EP04, 'Decisão'))) + h4('Ordem de execução', markdown(section(plans.EP04, 'Ordem de execução'))) + h4('Como utilizar', markdown(section(plans.EP04, 'Como utilizar'))) + h4('Rollback', markdown(section(plans.EP04, 'Rollback'))),
    'front-modulos': own('ep04-front.html', 'modulos'),
    'front-arvore': own('ep04-front.html', 'arvore'),
    'front-praticas': own('ep04-front.html', 'praticas'),
    backend: '',
    'back-stack': own('ep04-back.html', 'stack'),
    'back-componentes': own('ep04-back.html', 'componentes'),
    'back-tecnicos': own('ep04-back.html', 'tecnicos'),
    'back-endpoints': own('ep04-back.html', 'endpoints'),
    'back-modulos': own('ep04-back.html', 'modulos'),
    'back-sequencias': own('ep04-back.html', 'sequencias'),
    'back-arvore': own('ep04-back.html', 'arvore'),
    'back-praticas': own('ep04-back.html', 'praticas'),
  }
}

/* EP05: visão + plano (reação Curtir no match). Sem wireframe/hi-fi/DS/classes. Random Like (roleta) fica fora. */
function ep05() {
  return {
    title: 'Curtir',
    sectionsOnly: true,
    visao: '',
    contexto: own('ep05-visao.html', 'contexto'),
    objetivo: own('ep05-visao.html', 'objetivo'),
    requisitos: '',
    funcionais: own('ep05-requisitos.html', 'funcionais'),
    'nao-funcionais': own('ep05-requisitos.html', 'nao-funcionais'),
    bdd: own('ep05-requisitos.html', 'bdd'),
    frontend: '',
    'front-stack': own('ep05-front.html', 'stack'),
    'front-tecnicos': own('ep05-front.html', 'tecnicos') + h4('Decisão', markdown(section(plans.EP05, 'Decisão'))) + h4('Ordem de execução', markdown(section(plans.EP05, 'Ordem de execução'))) + h4('Como utilizar', markdown(section(plans.EP05, 'Como utilizar'))) + h4('Rollback', markdown(section(plans.EP05, 'Rollback'))),
    'front-modulos': own('ep05-front.html', 'modulos'),
    'front-arvore': own('ep05-front.html', 'arvore'),
    'front-praticas': own('ep05-front.html', 'praticas'),
    backend: '',
    'back-stack': own('ep05-back.html', 'stack'),
    'back-componentes': own('ep05-back.html', 'componentes'),
    'back-tecnicos': own('ep05-back.html', 'tecnicos') + h4('Contrato', markdown(section(plans.EP05, 'Contrato'))),
    'back-endpoints': own('ep05-back.html', 'endpoints'),
    'back-modulos': own('ep05-back.html', 'modulos'),
    'back-sequencias': own('ep05-back.html', 'sequencias'),
    'back-arvore': own('ep05-back.html', 'arvore'),
    'back-praticas': own('ep05-back.html', 'praticas'),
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
const epics = { EP01: ep01(), EP02: ep02(), EP03: ep03(), EP04: ep04(), EP05: ep05() }
const wires = Object.fromEntries(Object.keys(epics).map((ep) => [ep, epics[ep].wireframe === undefined ? '' : wireframe(ep)]))

const sources = []
const templates = Object.entries(epics).map(([ep, data]) => {
  const body = OUTLINE.flatMap(([id, title, number, level]) => {
    if (data[id] === undefined) {
      if (data.sectionsOnly) return []
      throw new Error(`${ep}: falta ${id}`)
    }
    const tag = ['h2', 'h3', 'h4'][level]
    return [`<${tag} id="${id}"${level ? ' class="sub"' : ''}><span>${number}</span>${title}</${tag}>${data[id]}`]
  }).join('\n')
  let html = `<h1>${ep} · ${data.title}</h1>\n${body}`
  html = html.replace(/<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g, (_, src) => `<pre class="mermaid">${src}</pre>`)
  html = html.replace(/<pre class="mermaid">([\s\S]*?)<\/pre>/g, (_, src) => `{{svg:${sources.push(unescape(src.trim())) - 1}}}`)
  if (ep === 'EP01') {
    const mention = html.match(/.{0,60}random.?call.{0,40}/i)
    if (mention) throw new Error(`EP01 cita o Random Call: ${mention[0]}`)
  }
  if (html.includes('(plano)')) throw new Error(`${ep}: sobrou a marca (plano)`)
  const leftover = html.match(/\{\{(?!svg:)[\w-]+[:}][^}]*\}/)
  if (leftover) throw new Error(`marcador sem troca: ${leftover[0]}`)
  return [ep, html]
})
const svgs = renderDiagrams(sources)
templates.push(['CHANGELOG', `<h1>Change log</h1>\n${markdown(changelog.replace(/^# .*\n/, ''), 0)}`])

const logo = dataUri(join(hifi, 'brand/logo-horizontal-preto-transparente.svg'))
const nav = OUTLINE.map(([id, title, number, level]) => `<a href="#${id}" data-sec="${id}"${level ? ` class="sub${level > 1 ? ' sub2' : ''}"` : ''}>${number} · ${title}</a>`).join('')
const options = Object.entries(epics).map(([ep, d]) => `<option value="${ep}">${ep} · ${d.title}</option>`).join('')
  + `<option value="CHANGELOG">Change log · ${version}</option>`

const font = (name, file) => `@font-face{font-family:${name};src:url(${dataUri(join(hifi, 'fonts', file))});font-weight:300 900}`
const style = `${font('Gabarito', 'Gabarito-Variable.ttf')}${font('Figtree', 'Figtree-Variable.ttf')}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:#fff;color:#1a1a1a;font:15px/1.55 Figtree,system-ui,sans-serif;display:grid;grid-template-columns:270px minmax(0,1fr)}
aside{position:sticky;top:0;height:100vh;overflow:auto;background:#000;color:#fff;padding:22px 14px;display:flex;flex-direction:column;gap:2px}
aside img{height:28px;align-self:flex-start;margin:0 10px 8px}.versao{flex:none;align-self:flex-start;margin:0 10px 18px;padding:0;border:0;background:none;color:#ccc;font:13px Figtree,sans-serif;text-decoration:underline;cursor:pointer}.versao:focus-visible{outline:3px solid #e0005a}
aside label{font-weight:700;padding:0 10px 4px}
aside select{font:700 14px Figtree,sans-serif;background:#fff;color:#000;border:0;border-radius:99px;padding:9px 12px;margin:0 4px 18px;cursor:pointer}
aside select:focus-visible{outline:3px solid #e0005a}
aside a{color:#fff;text-decoration:none;padding:6px 10px;border-radius:8px;font-weight:600}
aside a{flex:none}aside a.sub{padding-left:24px;font-weight:400;color:#ccc}aside a.sub2{padding-left:42px;font-size:14px}aside a:hover,aside a:focus-visible{background:#222;color:#fff}
main{padding:28px clamp(16px,4vw,56px) 80px;max-width:1260px;width:100%}
h1,h2,h3,h4,h5,h6{font-family:Gabarito,system-ui,sans-serif;color:#000;line-height:1.2}h1{font-size:36px;margin:0}
h2{font-size:28px;margin:56px 0 16px;padding-top:20px;border-top:3px solid #000;scroll-margin-top:12px}h2 span,.sub span{color:#e0005a;margin-right:12px}
h3{font-size:20px;margin:32px 0 10px}h3.sub{font-size:24px;margin-top:44px;scroll-margin-top:12px}h4{font-size:17px;margin:22px 0 8px}h4.sub{font-size:20px;margin-top:32px;scroll-margin-top:12px}h5,h6{font-size:15px;margin:18px 0 6px}
table{border-collapse:collapse;width:100%;margin:12px 0;display:block;overflow-x:auto}
th,td{border:1px solid #e0e0e0;padding:7px 10px;text-align:left;vertical-align:top}th{background:#f2f2f2;font-weight:700}
code{font:13px ui-monospace,Menlo,monospace;background:#f2f2f2;padding:1px 5px;border-radius:5px;overflow-wrap:anywhere}
.rotas code{white-space:nowrap}
pre{background:#f2f2f2;border-radius:10px;padding:14px 16px;overflow-x:auto}pre code{background:none;padding:0;overflow-wrap:normal}
em{font-style:normal;font-weight:700;color:#e0005a;white-space:nowrap}
ins,mark,del{text-decoration:none;background:none;font-weight:700}ins{color:#13803a}mark{color:#7c48c4}del{color:#e0005a}
.arvore pre{line-height:1.35}
h4 code,h5 code{font-size:inherit;font-weight:700}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:0 18px}.cols>*{min-width:0}.cols h4{margin-bottom:0}.arvore{grid-template-columns:repeat(auto-fit,minmax(360px,1fr))}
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
  document.querySelectorAll('aside a[data-sec]').forEach((a)=>{a.hidden=!main.querySelector('#'+a.dataset.sec)});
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
document.querySelector('.versao').addEventListener('click',()=>{select.value='CHANGELOG';select.dispatchEvent(new Event('change'))});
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
<body><aside><img src="${logo}" alt="Clozzy"><button class="versao" type="button">Versão ${version} · change log</button><label for="ep">Épico</label><select id="ep">${options}</select><nav aria-label="Índice" style="display:contents">${nav}</nav></aside><main></main>
${templates.map(([ep, t]) => `<template id="tpl-${ep}">${t.replace(/\{\{svg:(\d+)\}\}/g, (_, i) => `<div class="diagrama">${svgs[i]}</div>`)}</template>`).join('\n')}
<script>${inlineScript(script)}</script></body></html>
`
writeFileSync(join(here, 'clozzy-documento-tecnico.html'), html)
rmSync(tmp, { recursive: true, force: true })
console.log(`clozzy-documento-tecnico.html · ${(html.length / 1e6).toFixed(1)} MB · ${svgs.length} diagramas`)
