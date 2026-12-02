# Converte a configuração do Win11Debloat (MIT, Raphire) em dados para o Day of Judgement.
import json, re, shutil, sys, os
REPO, APP = sys.argv[1], sys.argv[2]
C = os.path.join(REPO, 'Config')
J = lambda p: json.load(open(p, encoding='utf-8-sig'))

feat = J(f'{C}/Features.json')
pt = J(f'{C}/Languages/pt-BR/Features.json')
LANGS = {'pt': 'pt-BR', 'en': 'en-US', 'es': 'es-ES', 'ja': 'ja-JP', 'ru': 'ru-RU', 'ko': 'ko-KR'}
def LJ(lang, f):
    try: return J(f'{C}/Languages/{LANGS[lang]}/{f}')
    except Exception: return {}
TR = {l: LJ(l, 'Features.json') for l in LANGS}
CATTR = {l: LJ(l, 'Categories.json') for l in LANGS}
APPTR = {l: LJ(l, 'Apps.json') for l in LANGS}
cats_pt = J(f'{C}/Languages/pt-BR/Categories.json')
apps = J(f'{C}/Apps.json')['Apps']
apps_pt = J(f'{C}/Languages/pt-BR/Apps.json')
defaults = [s['Name'] for s in J(f'{C}/DefaultSettings.json')['Settings'] if s['Value']]

HIVES = {'HKEY_CURRENT_USER': 'HKEY_CURRENT_USER', 'HKEY_LOCAL_MACHINE': 'HKEY_LOCAL_MACHINE', 'HKEY_CLASSES_ROOT': 'HKEY_CLASSES_ROOT', 'HKEY_USERS': 'HKEY_USERS'}

def parse_reg(path):
    raw = open(path, 'rb').read()
    txt = raw.decode('utf-16') if raw[:2] in (b'\xff\xfe', b'\xfe\xff') else raw.decode('utf-8-sig')
    lines, buf = [], ''
    for ln in txt.splitlines():
        ln = ln.rstrip()
        if ln.endswith('\\') and not ln.startswith('['):
            buf += ln[:-1].strip(); continue
        lines.append(buf + ln.strip()); buf = ''
    ops, key = [], None
    for ln in lines:
        if not ln or ln.startswith(';') or ln.startswith('Windows Registry'): continue
        m = re.match(r'^\[(-?)(.+)\]$', ln)
        if m:
            key = 'Registry::' + m.group(2)
            if m.group(1): ops.append({'k': key, 'chk': 'nokey'}); key = None
            continue
        if key is None: continue
        m = re.match(r'^(@|"((?:[^"\\]|\\.)*)")=(.*)$', ln)
        if not m: continue
        name = '(default)' if m.group(1) == '@' else m.group(2).replace('\\"', '"').replace('\\\\', '\\')
        val = m.group(3)
        if val == '-': ops.append({'k': key, 'n': name, 'v': None}); continue
        if val.startswith('dword:'): ops.append({'k': key, 'n': name, 't': 'd', 'v': int(val[6:], 16)}); continue
        if val.startswith('"'):
            s = val[1:-1].replace('\\"', '"').replace('\\\\', '\\'); ops.append({'k': key, 'n': name, 't': 's', 'v': s}); continue
        if val.startswith('hex:'):
            b = [int(x, 16) for x in val[4:].split(',') if x]; ops.append({'k': key, 'n': name, 't': 'b', 'v': b}); continue
        ops.append({'k': key, 'n': name, 't': 'skip'})  # hex(2)/hex(7)/qword: aplicado, mas não comparado
    return ops

cat_names = {c['Name']: c['CategoryId'] for c in feat['Categories']}
regdir = os.path.join(REPO, 'Regfiles')
out_reg = os.path.join(APP, 'assets', 'debloat')
shutil.rmtree(out_reg, ignore_errors=True)
os.makedirs(os.path.join(out_reg, 'Undo'))
features = []
for f in feat['Features']:
    if not f.get('RegistryKey'): continue
    fid = f['FeatureId']; tr = pt['Features'].get(fid, {})
    reg = f['RegistryKey']; undo = f.get('RegistryUndoKey')
    if not os.path.exists(os.path.join(regdir, reg)): continue
    shutil.copy(os.path.join(regdir, reg), os.path.join(out_reg, reg))
    if undo and os.path.exists(os.path.join(regdir, 'Undo', undo)): shutil.copy(os.path.join(regdir, 'Undo', undo), os.path.join(out_reg, 'Undo', undo))
    else: undo = None
    features.append({'id': fid, 'cat': cat_names.get(f.get('Category'), 'Other'), 'prio': f.get('Priority') or 99, 'label': tr.get('Label', fid), 'tip': tr.get('ToolTip', ''),
        'undoLabel': tr.get('UndoLabel', ''), 'reg': reg, 'undo': undo, 'min': f.get('MinVersion'), 'max': f.get('MaxVersion'), 'reboot': bool(f.get('RequiresReboot')),
        'def': fid in defaults, 'ops': parse_reg(os.path.join(regdir, reg)),
        'i18n': {l: {'label': TR[l].get('Features', {}).get(fid, {}).get('Label'), 'tip': TR[l].get('Features', {}).get(fid, {}).get('ToolTip')} for l in LANGS if l != 'pt'}})
fids = {x['id'] for x in features}
groups = []
for g in feat['UiGroups']:
    opts = [v['FeatureIds'][0] for v in g['Values'] if v['FeatureIds'][0] in fids]
    if len(opts) < 2: continue
    tr = pt.get('UiGroups', {}).get(g['GroupId'], {})
    groups.append({'id': g['GroupId'], 'cat': cat_names.get(g.get('Category'), 'Other'), 'label': tr.get('Label', g['GroupId']), 'tip': tr.get('ToolTip', ''),
        'options': [{'id': o, 'label': tr.get('Values', {}).get(o, o), 'i18n': {l: TR[l].get('UiGroups', {}).get(g['GroupId'], {}).get('Values', {}).get(o) for l in LANGS if l != 'pt'}} for o in opts],
        'i18n': {l: {'label': TR[l].get('UiGroups', {}).get(g['GroupId'], {}).get('Label'), 'tip': TR[l].get('UiGroups', {}).get(g['GroupId'], {}).get('ToolTip')} for l in LANGS if l != 'pt'}})
cats = [{'id': c['CategoryId'], 'label': cats_pt.get(c['CategoryId'], {}).get('Label', c['Name']), 'i18n': {l: CATTR[l].get(c['CategoryId'], {}).get('Label') for l in LANGS if l != 'pt'}} for c in feat['Categories']]
applist = []
for a in apps:
    ids = a['AppId'] if isinstance(a['AppId'], list) else [a['AppId']]
    if 'Microsoft.Edge' in ids: continue  # remover o Edge quebra WebView2 e partes do Windows
    t = apps_pt.get(ids[0], {})
    applist.append({'id': ids[0], 'name': t.get('FriendlyName', ids[0]), 'desc': t.get('Description', ''), 'def': a['SelectedByDefault'], 'rec': a['Recommendation'], 'method': a['RemovalMethod'], 'i18n': {l: APPTR[l].get(ids[0], {}).get('Description') for l in LANGS if l != 'pt'}})
shutil.copy(os.path.join(REPO, 'LICENSE'), os.path.join(out_reg, 'LICENSE-Win11Debloat.txt'))
json.dump({'categories': cats, 'features': features, 'groups': groups, 'apps': applist, 'defaults': defaults}, open(os.path.join(APP, 'lib', 'debloat-data.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print(len(features), 'features', len(groups), 'groups', len(applist), 'apps', sum(1 for x in features for o in x['ops'] if o.get('t') == 'skip'), 'skip-ops')
