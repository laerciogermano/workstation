/* visual: hi-fi ou wireframe (?visual=). O wireframe fica isolado num shadow DOM, com o CSS dele */
'use strict';

const WF = (() => {
  const VISUALS = { hifi: 'Hi-fi', wireframe: 'Wireframe' };
  const on = () => document.body.dataset.visual === 'wireframe';

  let sheet;
  /* "#ep06f02" → "ep06f02" */
  const code = (hash) => (/^#((?:ep\d\d|pub)f\d\d)$/.exec(hash) || [])[1] || '';

  /* você na chamada: arrastável, como no wireframe */
  function drag(e) {
    const me = e.target.closest('.rv-self'); if (!me) return;
    e.preventDefault();
    const box = me.parentElement, k = box.getBoundingClientRect().width / box.offsetWidth || 1;
    const x = me.offsetLeft, y = me.offsetTop, sx = e.clientX, sy = e.clientY;
    const clamp = (v, max) => Math.max(0, Math.min(max, v));
    const move = (m) => Object.assign(me.style, { left: `${clamp(x + (m.clientX - sx) / k, box.clientWidth - me.offsetWidth)}px`, top: `${clamp(y + (m.clientY - sy) / k, box.clientHeight - me.offsetHeight)}px`, right: 'auto' });
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  }

  customElements.define('wf-screen', class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(`${WIRE.css}\n:host{all:initial;display:block}\n.wfroot{background:none}.wfroot>.phone,.wfroot>.browser{background:#fff}`); }
      const root = this.attachShadow({ mode: 'open' });
      root.adoptedStyleSheets = [sheet];
      const s = WIRE.s[this.getAttribute('code')], html = s && s[this.getAttribute('dev')];
      root.innerHTML = `<div class="wfroot">${html || `<div class="${this.getAttribute('dev') === 'w' ? 'browser' : 'phone'}"><p style="margin:auto">sem wireframe</p></div>`}</div>`;
      root.addEventListener('pointerdown', drag);
      /* digitando no wireframe, as setas não trocam de tela */
      root.addEventListener('keydown', (e) => { if (e.composedPath()[0].matches('input')) e.stopPropagation(); });
      /* os links do wireframe (conta, foto, voltar) trocam a tela do protótipo */
      root.addEventListener('click', (e) => {
        const a = e.target.closest('a[href^="#"]'); if (!a) return;
        e.preventDefault();
        const to = code(a.getAttribute('href'));
        if (to) show(to); /* show: js/app.js */
      });
    }
  });

  const frame = (id) => `<div class="versoes">${[['phone wf', 'm'], ['phone win wf', 'w']].map(([cls, dev]) => `<div class="${cls}"><wf-screen code="${id}" dev="${dev}"></wf-screen></div>`).join('')}</div>`;

  const mark = () => document.querySelectorAll('[data-visual-id]').forEach((b) => { const sel = b.dataset.visualId === document.body.dataset.visual; b.classList.toggle('on', sel); b.setAttribute('aria-pressed', sel); });

  document.querySelectorAll('[data-visuals]').forEach((box) => box.insertAdjacentHTML('beforeend', Object.entries(VISUALS).map(([v, n]) => `<button type="button" class="vbtn" data-visual-id="${v}">${n}</button>`).join('')));
  let first = new URLSearchParams(location.search).get('visual');
  if (!VISUALS[first]) { try { first = localStorage.getItem('cz-hifi-visual'); } catch (e) { first = null; } }
  document.body.dataset.visual = VISUALS[first] ? first : 'hifi';
  mark();

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-visual-id]'); if (!b) return;
    const v = b.dataset.visualId;
    document.body.dataset.visual = v;
    mark();
    try { localStorage.setItem('cz-hifi-visual', v); } catch (err) { /* sem armazenamento */ }
    const u = new URL(location.href); u.searchParams.set('visual', v); history.replaceState(null, '', u);
    repaint(); /* js/app.js */
  });

  return { on, frame };
})();
