#!/usr/bin/env python3
"""Lê as planilhas "Balanço_Capital" e "Cartões" do Trello e gera JSON para importar-financeiro.mjs.

  python3 scripts/xlsx-financeiro-para-json.py capital "<Balanço_Capital.xlsx>" saida.json
  python3 scripts/xlsx-financeiro-para-json.py fluxo "<Fluxo Previsto 2025.xlsx>" saida.json
  python3 scripts/xlsx-financeiro-para-json.py cartoes "<Cartões.xlsx>" saida.json
"""
import json, re, sys, datetime as dt
import openpyxl

MESES = {'jan': 1, 'fev': 2, 'mar': 3, 'abr': 4, 'mai': 5, 'jun': 6, 'jul': 7, 'ago': 8, 'set': 9, 'out': 10, 'nov': 11, 'dez': 12}
PT = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO']

ALIAS = {'OLIVIA (NUBANK)': 'NUBANK (OLIVIA)', 'OLIVIA (SANTANDER)': 'SANTANDER (OLIVIA)', 'ABW (SANTANDER)': 'SANTANDER (ABW)'}

def num(v):
    return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else None

def iso(v):
    return v.strftime('%Y-%m-%d') if isinstance(v, (dt.datetime, dt.date)) else None

def capital(wb):
    itens, perda = [], {}
    for ws in wb:
        m = re.match(r'Balanço (\w{3})(\d{2})$', ws.title)
        if not m or m.group(1).lower() not in MESES:
            continue
        mes = f"20{m.group(2)}-{MESES[m.group(1).lower()]:02d}"
        bloco, cat, ordem, vistos = 'ativo', '', 0, set()
        for r in range(2, 40):
            a, b, c = (ws.cell(r, k).value for k in (1, 2, 3))
            if a == 'Categoria':          # 2º cabeçalho: começa o bloco de passivos
                bloco, cat = 'passivo', ''
                continue
            if b == 'Total':
                if bloco == 'passivo':
                    break
                continue
            if r > 2 and a == 'Produtos comprados/não faturados':   # bloco repetido mais abaixo (rascunho)
                break
            v = num(c)
            if a:
                cat = str(a).strip()
            if v is None or v == 0:
                continue
            desc = b.strftime('%m/%y') if isinstance(b, (dt.datetime, dt.date)) else str(b or '').strip()
            if bloco == 'passivo' and not a and not cat:
                cat = 'Outros'
            categoria = cat or str(b)
            if bloco == 'passivo' and b == 'Pgtos atrasados não vamos receber':
                perda[mes] = v   # não é dívida: reduz o que dá para recuperar dos pagamentos vencidos
                continue
            chave = (bloco, categoria, desc)
            if chave in vistos:
                continue
            vistos.add(chave)
            obs = ws.cell(r, 4).value
            it = {'mes': mes, 'lado': bloco, 'categoria': categoria, 'descricao': desc if desc != categoria else '', 'valor': v, 'ordem': ordem}
            if bloco == 'ativo' and categoria == 'Vencidas':
                it['observacao'] = 'Pagamentos atrasados; ajuste "recuperável" conforme o que ainda dá para receber'
            if isinstance(obs, str):
                it['observacao'] = obs.strip()
            itens.append(it); ordem += 1
    for it in itens:
        if it['lado'] == 'ativo' and it['categoria'] == 'Vencidas' and it['mes'] in perda:
            it['recuperavel'] = round(it['valor'] - perda[it['mes']], 2)
            it['observacao'] = f"Recuperável = vencido − R$ {perda[it['mes']]:,.2f} que não vamos receber (planilha)".replace(',', 'X').replace('.', ',').replace('X', '.')
    return {'itens': itens}

def cartoes(wb):
    out = {'cartoes': {}, 'faturas': [], 'lancamentos': []}
    for ws in wb:
        m = re.match(r'(\w+) (\d{4})$', ws.title)
        if not m or m.group(1) not in PT:
            continue
        mes = f"{m.group(2)}-{PT.index(m.group(1)) + 1:02d}"
        cols = {}
        for c in range(4, ws.max_column + 1):
            nome = ws.cell(1, c).value
            if isinstance(nome, str) and nome.strip():
                cols[c] = ALIAS.get(nome.strip(), nome.strip())
        if not cols:
            continue
        for c, nome in cols.items():
            lim = num(ws.cell(3, c).value)
            out['cartoes'].setdefault(nome, {'nome': nome, 'limiteTotal': lim})
            if lim and not out['cartoes'][nome].get('limiteTotal'):
                out['cartoes'][nome]['limiteTotal'] = lim
            out['faturas'].append({'cartao': nome, 'mes': mes, 'vencimento': iso(ws.cell(2, c).value), 'limiteTotal': lim})
        ultima = max(cols)
        for r in range(10, ws.max_row + 1):
            data, ped, prod = (ws.cell(r, k).value for k in (1, 2, 3))
            if data is None and ped is None and prod is None:
                continue   # linha solta sem descrição: a planilha também a deixa fora da soma
            ok = any(str(ws.cell(r, k).value or '').strip().lower() == 'ok' for k in range(ultima + 1, ultima + 3))
            for c, nome in cols.items():
                v = num(ws.cell(r, c).value)
                if v is None or v == 0:
                    continue
                if ped is not None and isinstance(ped, float) and ped == int(ped):
                    ped = int(ped)
                out['lancamentos'].append({'cartao': nome, 'mes': mes, 'data': iso(data), 'pedido': None if ped is None else str(ped).strip(),
                                           'produto': None if prod is None else str(prod).strip(), 'valor': v, 'conferido': ok})
    out['cartoes'] = list(out['cartoes'].values())
    return out

def fluxo(wb):
    """Planilha "Fluxo Previsto": colunas de dias reais (2025+; as de 2020 são resto do modelo), linhas de entradas e de saídas por categoria."""
    out, resumo = [], []
    def norm(x): return re.sub(r'\s+', ' ', str(x or '')).strip()
    for ws in wb:
        if not re.match(r'\w+ 20\d\d$', ws.title):
            continue
        nome_mes, ano_aba = ws.title.split()
        mes_aba = [m.capitalize() for m in PT].index(nome_mes) + 1
        dias = {c: ws.cell(1, c).value for c in range(2, ws.max_column + 1)
                if isinstance(ws.cell(1, c).value, (dt.datetime, dt.date)) and ws.cell(1, c).value.year >= 2025}
        for c, d in list(dias.items()):   # erro de digitação de ano no cabeçalho (ex.: 22/08/2027 na aba de agosto de 2025)
            if d.month == mes_aba and d.year != int(ano_aba):
                dias[c] = d.replace(year=int(ano_aba))
            elif d.month != mes_aba or d.year != int(ano_aba):
                print('   aviso:', ws.title, 'coluna com data fora do mês:', d.date())
        rot = {r: norm(ws.cell(r, 1).value) for r in range(2, 40)}
        fim = next((r for r in range(2, 40) if rot[r].lower() == 'total'), 40)
        i_ent = [r for r in range(2, fim) if rot[r].lower() == 'entradas']
        i_sai = [r for r in range(2, fim) if rot[r].lower() in ('saídas', 'saidas')]
        if not i_ent or not i_sai:
            continue
        s0 = i_sai[0]
        det_e = [r for r in range(i_ent[0] + 1, s0) if rot[r] and rot[r].lower() != 'entradas']
        det_s = [r for r in range(s0 + 1, fim) if rot[r]]
        n0 = len(out)
        for c, d in dias.items():
            def v(r): return num(ws.cell(r, c).value)
            for tipo, tot_rows, det in (('entrada', i_ent, det_e), ('saida', i_sai, det_s)):
                tot = next((v(r) for r in tot_rows if v(r) is not None), None)
                soma = 0.0
                for r in det:
                    x = v(r)
                    if x:
                        out.append({'data': iso(d), 'tipo': tipo, 'categoria': rot[r], 'descricao': '', 'valor': round(x, 2)}); soma += x
                if tot is not None and tot - soma > 0.01:
                    out.append({'data': iso(d), 'tipo': tipo, 'categoria': 'Sem detalhe', 'descricao': 'diferença entre o total do dia e as linhas detalhadas', 'valor': round(tot - soma, 2)})
        resumo.append((ws.title, len(dias), len(out) - n0))
    for t in resumo: print('  ', t)
    return {'lancamentos': out}

tipo, arq, saida = sys.argv[1:4]
wb = openpyxl.load_workbook(arq, data_only=True)
dados = {'capital': capital, 'cartoes': cartoes, 'fluxo': fluxo}[tipo](wb)
json.dump({'tipo': tipo, **dados}, open(saida, 'w'), ensure_ascii=False, indent=1)
print(tipo, {k: len(v) for k, v in dados.items()})
