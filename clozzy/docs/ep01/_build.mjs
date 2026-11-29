// Gera clozzy-ep01.html: documento único e offline do EP01.
// Uso: npm install && node _build.mjs   (precisa de Google Chrome e de `npm install` em ../../web)
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..') // clozzy/
const web = join(root, 'web')
const hifi = join(root, 'docs/prototipo-hifi')
const deps = createRequire(join(process.env.DEPS || here, 'package.json'))
const { marked } = deps('marked')
const mermaidJs = deps.resolve('mermaid').replace(/dist\/.*$/, 'dist/mermaid.min.js')
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const tmp = mkdtempSync(join(tmpdir(), 'cz-ep01-'))

const read = (...p) => readFileSync(join(...p), 'utf8')
const MIME = { svg: 'image/svg+xml', jpg: 'image/jpeg', ttf: 'font/ttf' }
const dataUri = (file) => `data:${MIME[file.split('.').pop()]};base64,${readFileSync(file).toString('base64')}`
const inlineScript = (js) => js.replace(/<\/script/gi, '<\\/script')
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
/* troca obrigatória: falha o build se a fonte mudou */
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`trecho não encontrado: ${from}`)
  return text.replace(from, () => to)
}

/* ---------- 1. design system (build do Vite embutido) ---------- */
async function designSystem() {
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
  html = swap(html, '</head>', `<style>${bundle('.css')}</style></head>`)
  return swap(html, '</body>', `<script type="module">${inlineScript(js)}</script></body>`)
}

/* ---------- 2. hi-fi (protótipo filtrado no EP01) ---------- */
function prototype() {
  const assets = {}
  for (const dir of ['brand', 'img']) {
    for (const f of readdirSync(join(hifi, dir))) if (MIME[f.split('.').pop()]) assets[`${dir}/${f}`] = dataUri(join(hifi, dir, f))
  }
  const css = ['styles.css', 'web/web.css', 'views.css'].map((f) => read(hifi, f)).join('\n')
    .replace(/url\((?:\.\.\/)?((?:fonts|brand|img)\/[^)'"]+)\)/g, (_, p) => `url(${dataUri(join(hifi, p))})`)
  const only = '.masthead,.bar-top,#decisoes,#rastreio,footer.site,[data-visuals],.panel .frow:not([aria-label=Tema]):not([aria-label=Dispositivo]),#gallery .ep:not(#ep01){display:none!important}'

  const page = read(hifi, 'index.html')
  let body = page.slice(page.indexOf('<body>') + 6, page.indexOf('</body>'))
  body = body.replace(/<script[\s\S]*?<\/script>\s*/g, '').replace(/(?:brand|img)\/[\w-]+\.(?:svg|jpg)/g, (m) => assets[m] || m)

  const scripts = []
  for (const m of page.matchAll(/<script(?: src="([^"?]+)[^"]*")?>([\s\S]*?)<\/script>/g)) {
    const [, src, inline] = m
    if (src === 'js/wireframe.js' || src === 'js/wf-mode.js') continue // o documento mostra só o hi-fi
    let js = src ? read(hifi, src) : inline
    if (src === 'js/app.js') {
      js = swap(js, 'const picked = savedEps();', "const picked = new Set(['EP01']);")
      js = swap(js, 'const phone = (id, t = theme, level = 0) =>', 'const rawPhone = (id, t, level) =>')
      js = swap(js, '/* js/epic.js */', '\nconst phone = (id, t = theme, level = 0) => withAssets(rawPhone(id, t, level));')
      js = swap(js, '<img class="wm" src="${A}brand/logo-horizontal-preto-transparente.svg"', `<img class="wm" src="\${withAssets('brand/logo-horizontal-preto-transparente.svg')}"`)
    }
    scripts.push(js)
  }
  const boot = `const ASSETS=${JSON.stringify(assets)};
const withAssets=(html)=>html.replace(/(?:brand|img)\\/[\\w-]+\\.(?:svg|jpg)/g,(m)=>ASSETS[m]||m);
const WF={on:()=>false};
/* dentro de um iframe srcdoc o endereço não pode mudar */
{const r=history.replaceState.bind(history);history.replaceState=(...a)=>{try{r(...a)}catch(e){}};}`

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Clozzy · hi-fi EP01</title><style>${css}\n${only}</style></head><body>${body}${[boot, ...scripts].map((s) => `<script>${inlineScript(s)}</script>`).join('')}</body></html>`
}

/* ---------- 3. plano (trechos das fontes em Markdown) ---------- */
const plan = read(root, 'implementation-plan/EP-01-conta-simplificada.md')
const requirements = read(root, 'docs/requisitos.md')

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
const markdown = (md, shift) =>
  marked.parse(md)
    .replace(/<a href="(?!https:)[^"]*">([\s\S]*?)<\/a>/g, '$1')
    .replace(/<a href=/g, '<a target="_blank" rel="noopener noreferrer" href=')
    .replace(/<(\/?)h([1-6])/g, (_, slash, n) => `<${slash}h${Math.min(6, Number(n) + shift)}`)
const mermaidOf = (md, title) => {
  const m = section(md, title).match(/```mermaid\n([\s\S]*?)```/)
  if (!m) throw new Error(`sem diagrama em: ${title}`)
  return m[1].replace(/</g, '&lt;').replace(/>/g, '&gt;').trim()
}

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
const S=${JSON.stringify(sources).replace(/</g, '\\u003c')};
(async()=>{mermaid.initialize(${JSON.stringify(theme)});
for(let i=0;i<S.length;i++){const d=document.createElement('template');d.id='out'+i;
try{d.innerHTML=(await mermaid.render('czm'+i,S[i])).svg}catch(e){d.innerHTML='<b>ERRO '+i+': '+e.message+'</b>'}
document.body.append(d)}})();
</script></body>`)
  const dom = execFileSync(chrome, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--virtual-time-budget=30000', '--dump-dom', pathToFileURL(page).href], { encoding: 'utf8', maxBuffer: 64e6, timeout: 120_000, stdio: ['ignore', 'pipe', 'ignore'] })
  return sources.map((_, i) => {
    const m = dom.match(new RegExp(`<template id="out${i}">([\\s\\S]*?)</template>`))
    if (!m || !m[1].startsWith('<svg')) throw new Error(`diagrama ${i} falhou: ${m ? m[1].slice(0, 300) : 'sem saída'}`)
    return m[1]
  })
}
const unescape = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

/* ---------- árvore de arquivos: código de hoje + o que o plano ainda muda ---------- */
const account = (...names) => names.map((n) => `src/features/account/${n}`)
const CHANGES = {
  api: {
    '+': ['.npmrc', 'vitest.config.ts', 'src/accounts/dto/update-me.dto.ts', 'src/auth/badge-code.ts', 'src/auth/badge-code.spec.ts', 'src/auth/secret-token.ts', 'src/auth/session-cookie.ts', 'src/auth/session.guard.ts', 'src/common/csrf.guard.ts', 'src/common/problem.filter.ts', 'src/database/migrations/<ts>-ep01-sessao-cracha.ts', 'src/sessions/dto/badge-session.dto.ts', 'test/bdd/f04-nome.e2e-spec.ts', 'test/bdd/f07-cracha.e2e-spec.ts'],
    '~': ['.env.example', 'docker-compose.yml', 'package.json', 'tsconfig.json', 'src/accounts/accounts.service.ts', 'src/accounts/entities/account.entity.ts', 'src/accounts/entities/session.entity.ts', 'src/accounts/me.controller.ts', 'src/accounts/avatar.controller.ts', 'src/auth/auth.module.ts', 'src/auth/current-auth.decorator.ts', 'src/common/common.module.ts', 'src/common/configure-app.ts', 'src/common/env.ts', 'src/common/health.controller.ts', 'src/sessions/sessions.controller.ts', 'src/sessions/sessions.service.ts', 'src/sessions/dto/create-session.dto.ts', 'src/sessions/dto/session-response.dto.ts'],
    '−': ['test/jest-e2e.json', 'src/database/migrations/1795824000000-ep01-conta.ts', 'src/common/error.filter.ts', ...['client-uuid.hash.ts', 'client-uuid.hash.spec.ts', 'jwt-auth.guard.ts', 'jwt.strategy.ts', 'jwt.strategy.spec.ts', 'token.service.ts', 'token.service.spec.ts'].map((f) => `src/auth/${f}`)],
  },
  web: {
    '+': ['.npmrc', 'playwright.config.ts', 'e2e/ep-01-conta.spec.ts', 'src/app/HomePlaceholder.tsx', 'src/app/RouteError.tsx', ...account('queries.ts', 'mutations.ts'), ...['EntryScreen', 'SettingsScreen', 'NameScreen', 'ThemeScreen', 'BadgeSignInScreen'].flatMap((n) => account(`${n}.tsx`, `${n}.test.tsx`))],
    '~': ['.env.example', 'package.json', 'tsconfig.json', 'vite.config.ts', 'eslint.config.js', 'index.html', 'src/app/AppShell.tsx', 'src/app/routes.tsx', 'src/app/SessionBootstrap.tsx', 'src/app/queryClient.ts', ...account('AccountLifecycleScreen.tsx', 'AvatarScreen.tsx', 'BadgeCard.tsx', 'BadgeScreen.tsx', 'badge.ts'), 'src/shared/api/client.ts', 'src/shared/api/http.ts', 'src/shared/api/types.ts', 'src/shared/auth/session.ts', 'src/shared/auth/stores.ts', 'src/shared/theme/theme.ts', 'src/shared/ui/ListRow.tsx', 'src/shared/ui/tokens.css'],
    '−': account('api.ts', 'AccountHub.tsx', 'SessionScreen.tsx', 'legacy/TabBar.tsx', 'legacy/Text.tsx', 'legacy/UuidLabel.tsx'),
  },
}
const TAG = { '+': 'ins', '~': 'mark', '−': 'del' }

function tree(app) {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '.'], { cwd: join(root, app), encoding: 'utf8' })
    .split('\n').filter((f) => f && existsSync(join(root, app, f)) && !/\.(svg|module\.css)$|package-lock\.json$/.test(f))
  const marks = new Map()
  for (const [mark, list] of Object.entries(CHANGES[app])) {
    for (const f of list) {
      if ((mark === '+') === files.includes(f)) throw new Error(`árvore desatualizada: ${mark} ${app}/${f}`)
      marks.set(f, mark)
    }
  }
  const top = {}
  for (const f of new Set([...files, ...marks.keys()])) {
    const parts = f.split('/')
    let node = top
    parts.slice(0, -1).forEach((p) => { node = node[p] ||= {} })
    node[parts.at(-1)] = f
  }
  const esc = (s) => s.replace(/</g, '&lt;')
  const lines = (node, pad) => Object.entries(node)
    .sort(([a, x], [b, y]) => (typeof y === 'object') - (typeof x === 'object') || a.localeCompare(b))
    .flatMap(([name, v], i, all) => {
      const last = i === all.length - 1
      const dir = typeof v === 'object'
      const mark = !dir && marks.get(v)
      const text = dir ? `${esc(name)}/` : mark ? `<${TAG[mark]}>${esc(name)}  ${mark}</${TAG[mark]}>` : esc(name)
      return [`${pad}${last ? '└── ' : '├── '}${text}`, ...(dir ? lines(v, pad + (last ? '    ' : '│   ')) : [])]
    })
  return `<pre><code>${lines(top, '').join('\n')}</code></pre>`
}

/* ---------- montagem ---------- */
if (!existsSync(join(web, 'node_modules'))) throw new Error('rode `npm install` em clozzy/web')
const frames = {
  ds: ['Design system', await designSystem()],
  hifi: ['Protótipo hi-fi EP01', prototype()],
}
const logo = dataUri(join(hifi, 'brand/logo-horizontal-preto-transparente.svg'))
const frame = (key) => {
  const [title, html] = frames[key]
  return `<figure class="quadro"><button type="button" data-full>Tela cheia</button><iframe title="${title}" loading="lazy" allow="fullscreen" srcdoc="${attr(html)}"></iframe></figure>`
}

let body = read(here, 'conteudo.html')
  .replace(/\{\{mermaid-plano:([^}]+)\}\}/g, (_, t) => mermaidOf(plan, t))
  .replace(/\{\{plano:([^}]+)\}\}/g, (_, t) => markdown(section(plan, t), 1))
  .replace(/\{\{arvore:(\w+)\}\}/g, (_, app) => tree(app))
  .replace('{{requisitos}}', () => markdown(requirements.replace(/^# .*\n/, ''), 1))

const sources = []
body = body.replace(/<pre class="mermaid">([\s\S]*?)<\/pre>/g, (_, src) => `{{svg:${sources.push(unescape(src.trim())) - 1}}}`)
const svgs = renderDiagrams(sources)
body = body.replace(/\{\{svg:(\d+)\}\}/g, (_, i) => `<div class="diagrama">${svgs[i]}</div>`)
body = body.replaceAll('{{logo}}', logo).replace(/\{\{frame:(\w+)\}\}/g, (_, k) => frame(k))

const nav = [
  ['hifi', '1 · Design hi-fi'], ['design-system', '2 · Design system'], ['plano', '3 · Plano de implementação'],
  ['arquitetura', '3.1 · Arquitetura', 1], ['endpoints', '3.2 · Endpoints e contratos', 1], ['sequencias', '3.3 · Sequências', 1],
  ['modelagem', '3.4 · Modelagem de dados', 1], ['requisitos', '3.5 · Requisitos', 1],
  ['arvore', '3.6 · Árvore de arquivos', 1], ['bdd', '3.7 · BDD do hi-fi', 1], ['praticas', '3.8 · Boas práticas', 1],
].map(([id, t, sub]) => `<a href="#${id}"${sub ? ' class="sub"' : ''}>${t}</a>`).join('')

const font = (name, file) => `@font-face{font-family:${name};src:url(${dataUri(join(hifi, 'fonts', file))});font-weight:300 900}`
const style = `${font('Gabarito', 'Gabarito-Variable.ttf')}${font('Figtree', 'Figtree-Variable.ttf')}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:#fff;color:#1a1a1a;font:15px/1.55 Figtree,system-ui,sans-serif;display:grid;grid-template-columns:250px minmax(0,1fr)}
nav.indice{position:sticky;top:0;height:100vh;overflow:auto;background:#000;padding:24px 14px;display:flex;flex-direction:column;gap:2px}
nav.indice a{color:#fff;text-decoration:none;padding:7px 10px;border-radius:8px;font-weight:600}
nav.indice a.sub{padding-left:24px;font-weight:400;color:#ccc}nav.indice a:hover,nav.indice a:focus-visible{background:#222;color:#fff}
main{padding:32px clamp(16px,4vw,56px) 80px;max-width:1240px;width:100%}
.capa img{height:40px;background:#000;padding:8px 14px;border-radius:99px;box-sizing:content-box}
h1,h2,h3,h4,h5{font-family:Gabarito,system-ui,sans-serif;color:#000;line-height:1.2}h1{font-size:38px;margin:18px 0 4px}
h2{font-size:28px;margin:64px 0 16px;padding-top:20px;border-top:3px solid #000;scroll-margin-top:12px}h2 span{color:#e0005a;margin-right:12px}
h3{font-size:20px;margin:32px 0 10px}h4{font-size:16px;margin:22px 0 8px}
table{border-collapse:collapse;width:100%;margin:12px 0;display:block;overflow-x:auto}
th,td{border:1px solid #e0e0e0;padding:7px 10px;text-align:left;vertical-align:top}th{background:#f2f2f2;font-weight:700}
code{font:13px ui-monospace,Menlo,monospace;background:#f2f2f2;padding:1px 5px;border-radius:5px;overflow-wrap:anywhere}
.rotas code{white-space:nowrap}
pre{background:#f2f2f2;border-radius:10px;padding:14px 16px;overflow-x:auto}pre code{background:none;padding:0;overflow-wrap:normal}
em{font-style:normal;font-weight:700;color:#e0005a;white-space:nowrap}em.ok{color:#13803a}
ins,mark,del{text-decoration:none;background:none;font-weight:700}ins{color:#13803a}mark{color:#7c48c4}del{color:#e0005a}
.arvore pre{line-height:1.35}
h4 code{font-size:16px;font-weight:700}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:0 18px}.cols>*{min-width:0}.cols h4{margin-bottom:0}
.diagrama{border:1px solid #e0e0e0;border-radius:10px;padding:16px;overflow-x:auto;text-align:center}.diagrama svg{height:auto}
details{margin:20px 0;border:1px solid #e0e0e0;border-radius:10px;padding:10px 16px}summary{cursor:pointer;font-weight:700}
.quadro{margin:16px 0 0}.quadro iframe{display:block;width:100%;height:min(86vh,900px);border:1px solid #000;border-radius:12px;background:#000}
.quadro button{display:block;margin:0 0 8px auto;font:700 13px Figtree,sans-serif;background:#000;color:#fff;border:0;border-radius:99px;padding:8px 16px;cursor:pointer}
@media (max-width:860px){body{display:block}nav.indice{position:static;height:auto}}
@media print{body{display:block}nav.indice,.quadro{display:none}h2{break-before:page}.diagrama,tr{break-inside:avoid}}`

const script = `document.addEventListener('click',(e)=>{const b=e.target.closest('[data-full]');if(b)b.nextElementSibling.requestFullscreen()});
addEventListener('beforeprint',()=>document.querySelectorAll('details').forEach((d)=>{d.open=true}));`

const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Clozzy · EP01 Conta simplificada</title><style>${style}</style></head>
<body><nav class="indice" aria-label="Índice">${nav}</nav><main>${body}</main><script>${script}</script></body></html>
`
const leftover = body.replace(/srcdoc="[^"]*"/g, '').match(/\{\{[\w-]+[:}][^}]*\}/)
if (leftover) throw new Error(`marcador sem troca: ${leftover[0]}`)
writeFileSync(join(here, 'clozzy-ep01.html'), html)
rmSync(tmp, { recursive: true, force: true })
console.log(`clozzy-ep01.html · ${(html.length / 1e6).toFixed(1)} MB · ${svgs.length} diagramas`)
