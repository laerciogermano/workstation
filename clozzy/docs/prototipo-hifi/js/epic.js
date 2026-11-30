/* épicos acumulam, na ordem de js/meta.js: cada tela mostra o próprio épico e os anteriores (celular e web).
   Exceção: o EP02 mostra tudo o que o wireframe mostra; o que é de épico posterior avisa onde continua */
'use strict';
{
  /* conteúdo da tela: fica, mas não leva a um épico posterior */
  const CONTENT = '.boot,.pcard,.tile,.who,.tag,.lk-btn';
  const CONTENT_ROWS = ['ep03f01', 'ep03f02', 'ep03f03', 'ep03f04', 'ep03f06', 'ep05f01', 'ep20f02', 'ep27f03', 'ep27f08', 'ep28f06', 'ep29f01'];
  /* ação que conclui a função da própria tela: fica e avisa onde continua */
  const ACTION = '.dock .btn,.sheet .btn.primary,.composer .ib.primary';
  const DROP = /^(Mensagem|Compartilhar|No story|Ver como público|Abrir meu close|Denunciar ou bloquear|Completar )/;
  const BACK = /^(encerrar|recusar|Encerrar|Cancelar|Fechar|Agora não)$/;
  const FULL = ['EP02'];
  const PREVIEW = { ep08f02: 'bora hoje?', ep06f03: 'me conta depois' }; /* prévia da lista sem áudio nem foto */

  /* o que é de um épico posterior sem ter link: [seletor, épico que traz, só nesta tela] */
  const LATER = [
    ['.limit', 'EP21', 'ep20f02'], /* convite para completar o cadastro */
  ];

  const label = (el) => (el.getAttribute('aria-label') || el.textContent).trim();
  const unlink = (el) => { delete el.dataset.go; };

  /* posição do épico na ordem de entrega */
  const rank = (epic) => EPS.findIndex((e) => e.id === epic);
  window.epicRank = (id) => rank(META[id].ep.id);

  function scopeScreen(scr, id, level) {
    const full = FULL.includes(META[id].ep.id);
    /* a entrada do EP01 abre o Random Call: o menu dele já leva Random Call e Conta */
    if (full || META[id].ep.id === 'EP01') level = Math.max(level, rank('EP02'));
    const outside = (el) => META[el.dataset.go] && epicRank(el.dataset.go) > level;

    /* Conta: até o EP02, voltar ao Random Call e sem menu embaixo; depois (e na web, que tem o menu lateral), o contrário */
    if (id === 'ep01f02') {
      const web = scr.parentElement.classList.contains('win');
      $$(!web && level <= rank('EP02') ? '.tabs' : '.top>.ib[aria-label=Voltar]', scr).forEach((n) => n.remove());
    }

    /* o anel pontilhado na foto é dos Stories: até lá, a foto fica limpa */
    if ((id === 'ep01f02' || id === 'ep01f06') && rank('EP17') > level) $$('.profile-card .av, .badge .av', scr).forEach((n) => n.classList.remove('ring', 'story'));

    $$('[data-myname]', scr).forEach((n) => n.setAttribute('value', myName.get()));

    /* chamada: áudio e emoji são de épicos posteriores; no EP02 a caixa é só o texto */
    if (META[id].ep.id === 'EP02') [['Áudio', 'EP08'], ['Emoji', 'EP09']].forEach(([n, epic]) => { if (rank(epic) > level) $$(`.composer .ib[aria-label="${n}"]`, scr).forEach((b) => b.remove()); });

    /* Tema: marca o que está em uso (theme: js/app.js) */
    $$('[data-settheme]', scr).forEach((n) => { const on = n.dataset.settheme === theme; n.classList.toggle('sel', on); const r = n.querySelector('.rd'); if (r) r.classList.toggle('on', on); });

    $$('[data-go]', scr).forEach((el) => {
      if (!outside(el)) return;
      const to = el.dataset.go, name = label(el);
      if (full) {
        unlink(el);
        el.dataset.toast = name.startsWith('Denunciar') ? 'Denúncia enviada' : `Continua no épico ${META[to].ep.t}`;
        return;
      }
      if (el.closest('.tabs,.rail')) { el.remove(); return; }
      if (BACK.test(name)) { unlink(el); el.setAttribute('data-back', ''); return; }
      if (id === 'ep04f03' && name.startsWith('Denunciar')) { unlink(el); el.dataset.toast = 'Denúncia enviada'; return; }
      if (el.matches('.row') && (CONTENT_ROWS.includes(id) || (id === 'ep25f01' && name.startsWith('Termos')))) {
        const s = el.querySelector('small');
        if (PREVIEW[to] && s) s.textContent = PREVIEW[to];
        unlink(el); return;
      }
      if (el.matches(CONTENT) || (id === 'ep11f04' && name === 'Normal')) { unlink(el); return; }
      const keep = (el.matches(ACTION) && !DROP.test(name)) || ['Moderar', 'Moderação'].includes(name) || (id === 'ep33f03' && name === 'Ver perfil');
      if (keep) { unlink(el); if (!el.dataset.toast) el.dataset.toast = `Continua no épico ${META[to].ep.t}`; return; }
      el.remove();
    });

    /* Seguir é do Perfil: nem o EP02, que mostra tudo, tem ainda */
    if (rank('EP15') > level) $$('.peer .follow', scr).forEach((n) => n.remove());

    LATER.filter(([, epic, only]) => !full && rank(epic) > level && (!only || only === id)).forEach(([sel]) => $$(sel, scr).forEach((n) => n.remove()));
    if (id === 'ep15f06' && rank('EP21') > level) $$('.row', scr).filter((n) => n.textContent.includes('complete seus dados')).forEach((n) => n.remove());

    /* o que ficou sem função some junto */
    $$('.tabs,.rail', scr).forEach((n) => { if (!n.querySelector('button')) { n.remove(); scr.classList.remove('has-rail'); } });
    $$('.chips.seg', scr).forEach((n) => { if (n.children.length < 2) n.remove(); });
    $$('.story-reply', scr).forEach((n) => { if (!n.querySelector('[data-go],[data-toast],[data-like]')) n.remove(); });
    $$('.stories,.hls,.apps,.side,.acts,.two,.dock,.list,.calls', scr).forEach((n) => { if (!n.children.length) n.remove(); });
  }

  /* level: até onde a navegação já chegou; sem ele, o épico da própria tela */
  window.scopeEpic = (html, id, level = 0) => {
    const t = document.createElement('template');
    t.innerHTML = html;
    $$('.screen', t.content).forEach((scr) => scopeScreen(scr, id, Math.max(level, epicRank(id))));
    return t.innerHTML;
  };
}
