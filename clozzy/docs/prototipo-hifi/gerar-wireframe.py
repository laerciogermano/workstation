#!/usr/bin/env python3
"""Gera js/wireframe.js a partir de ../wireframes/completo.html (visual "Wireframe" do protótipo).
Rodar depois de mudar o wireframe: python3 gerar-wireframe.py"""
import json, re
from pathlib import Path

AQUI = Path(__file__).resolve().parent
html = (AQUI.parent / 'wireframes' / 'completo.html').read_text(encoding='utf-8')


def bloco(trecho, classe):
    """O <div class="classe">…</div> inteiro, ou None."""
    ini = trecho.find(f'<div class="{classe}">')
    if ini < 0:
        return None
    nivel = 0
    for m in re.finditer(r'<(/?)div\b[^>]*>', trecho[ini:]):
        nivel += -1 if m[1] else 1
        if not nivel:
            return trecho[ini:ini + m.end()]
    raise SystemExit(f'div sem fim: {classe}')


css = re.search(r'<style>(.*?)</style>', html, re.S)[1]
css = re.sub(r'^body\{', '.wfroot{', css, flags=re.M)
telas = {}
for card in re.findall(r'<article class="card[^"]*" id=.*?</article>', html, re.S):
    codigo = re.search(r'id="(\w+)"', card)[1]
    telas[codigo] = {k: v for k, v in (('m', bloco(card, 'phone')), ('w', bloco(card, 'browser'))) if v}
# ep02f05 é o menu do + (só celular): na web, a mesma tela da ep02f03
telas.get('ep02f05', {}).setdefault('w', telas['ep02f03']['w'])

saida = json.dumps({'css': css, 's': telas}, ensure_ascii=False, separators=(',', ':'))
(AQUI / 'js' / 'wireframe.js').write_text(
    "/* gerado por gerar-wireframe.py a partir de ../wireframes/completo.html: não editar */\n"
    f"'use strict';\nconst WIRE = {saida};\n", encoding='utf-8')
print(len(telas), 'telas')
