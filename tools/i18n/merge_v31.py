# Junta os lotes v31_*.py nos dicionários app/renderer/i18n/<lang>.js (bloco /*v31*/ ... /*/v3*/, substituível)
import json, re, sys, glob, os, importlib.util
here = os.path.dirname(os.path.abspath(__file__))
app = sys.argv[1]
rows = []
for f in sorted(glob.glob(os.path.join(here, 'v31_*.py'))):
    spec = importlib.util.spec_from_file_location('m', f); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    rows += m.R
L = ['en', 'es', 'ja', 'ru', 'ko']
bad = 0
for r in rows:
    if len(r) != 6: print('tamanho errado', r[0]); bad += 1; continue
    n = r[0].count('{}')
    for i, t in enumerate(r[1:]):
        if t.count('{}') != n: print('placeholder', L[i], r[0][:60]); bad += 1
if bad: sys.exit(1)
for i, l in enumerate(L):
    d = {}
    for r in rows:
        d[r[0]] = r[i + 1]
        # variante sem o {} final/inicial (quando o {} é um elemento HTML ao lado do texto)
        for k, v in ((r[0], r[i + 1]),):
            if k.endswith(' {}') and v.endswith(' {}') and k.count('{}') == 1: d.setdefault(k[:-3], v[:-3])
    p = os.path.join(app, 'renderer', 'i18n', l + '.js')
    s = open(p, encoding='utf-8').read()
    s = re.sub(r'\n/\*v31\*/[\s\S]*?/\*/v31\*/\n', '\n', s)
    s = s.rstrip() + f"\n/*v31*/Object.assign(window.I18N.{l}, {json.dumps(d, ensure_ascii=False)});/*/v31*/\n"
    open(p, 'w', encoding='utf-8').write(s)
print(len(rows), 'linhas mescladas')
