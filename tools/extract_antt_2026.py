import json
import urllib.request
from pathlib import Path
from lxml import html

url = 'https://anttlegis.antt.gov.br/action/UrlPublicasAction.php?acao=abrirAtoPublico&num_ato=00000022&sgl_tipo=POR&sgl_orgao=SUROC/ANTT/MT&vlr_ano=2026&seq_ato=000&cod_modulo=623&cod_menu=9230'
document = html.fromstring(urllib.request.urlopen(url, timeout=30).read().decode('latin-1'))
tables = document.xpath('//table')
result = {}
for name, index in [('A', 1), ('B', 3), ('C', 5), ('D', 7)]:
    rows = [[(' '.join(cell.text_content().split())) for cell in row.xpath('./td|./th')] for row in tables[index].xpath('.//tr')]
    rows = [row for row in rows if row]
    assert len(rows) == 24
    entries = []
    for i in range(0, 24, 2):
        first, second = rows[i:i + 2]
        offset = 3 if name == 'A' else 4
        assert len(first) == offset + 7 and len(second) == offset + 7
        parse = lambda value: float(value.replace('.', '').replace(',', '.')) if value else None
        entries.append({'label': first[0 if name == 'A' else 1], 'ccd': [parse(v) for v in first[offset:]], 'cc': [parse(v) for v in second[offset:]]})
    result[name] = entries
path = Path('apps/admin/src/features/antt/data/portaria-22-2026.json')
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('Geradas 4 tabelas, 12 tipos de carga por tabela.')
