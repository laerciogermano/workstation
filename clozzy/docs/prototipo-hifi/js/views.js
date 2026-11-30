/* junta as duas molduras e controla o que aparece: ambos · mobile · web (?ver=) */
'use strict';
{
  const web = window.CFG; /* moldura do navegador, de web/js/frame.js */
  const VIEWS = ['ambos', 'mobile', 'web'];
  const ver = () => document.body.dataset.ver;
  const pick = (mobile, desktop, both) => ({ mobile, web: desktop, ambos: both })[ver()];

  window.CFG = {
    mobile: MOBILE,
    frame: (id, t) => `<div class="versoes">${mobilePhone(id, t)}${web.frame(id, t)}</div>`,
    get size() { return pick([387, 800], web.size, [387 + web.size[0], web.size[1]]); },
    get pad() { return pick(120, web.pad, web.pad); },
    get side() { return pick(24, web.side, web.side + 24); },
    get min() { return pick(.35, web.min, web.min); },
    fluid: () => ver() === 'web', /* tela cheia em tamanho real */
  };

  const mark = () => document.querySelectorAll('[data-ver-id]').forEach((b) => { b.classList.toggle('on', b.dataset.verId === ver()); b.setAttribute('aria-pressed', b.dataset.verId === ver()); });
  const full = (on) => {
    const p = document.getElementById('player');
    p.classList.toggle('full', on && p.classList.contains('open'));
    document.getElementById('fs').textContent = p.classList.contains('full') ? 'Sair da tela cheia (F)' : 'Tela cheia (F)';
  };
  const setView = (v, keep) => {
    document.body.dataset.ver = v;
    mark();
    if (!keep) return;
    try { localStorage.setItem('cz-hifi-ver', v); } catch (e) { /* sem armazenamento */ }
    const u = new URL(location.href); u.searchParams.set('ver', v); history.replaceState(null, '', u);
    document.querySelectorAll('.strip').forEach((s) => { s.scrollLeft = 0; });
    if (v !== 'web') full(false);
    fit();
  };

  document.querySelectorAll('[data-views]').forEach((box) => box.insertAdjacentHTML('beforeend', VIEWS.map((v) => `<button type="button" class="vbtn" data-ver-id="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')));
  let first = new URLSearchParams(location.search).get('ver');
  if (!VIEWS.includes(first)) { try { first = localStorage.getItem('cz-hifi-ver'); } catch (e) { first = null; } }
  setView(VIEWS.includes(first) ? first : 'ambos');

  const toggleFull = () => { if (ver() !== 'web') return; full(!document.getElementById('player').classList.contains('full')); fit(); };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ver-id]'); if (b) setView(b.dataset.verId, true);
    if (e.target.closest('#fs')) toggleFull();
    if (e.target.closest('#close')) full(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input,textarea,select')) return;
    if (e.key.toLowerCase() === 'f') toggleFull();
    if (e.key === 'Escape') full(false);
  });
}
