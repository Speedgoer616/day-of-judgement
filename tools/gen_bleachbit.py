# Gera app/lib/bleachbit-data.json a partir dos CleanerML do BleachBit (GPL-3.0-or-later).
# Uso: python tools/gen_bleachbit.py <pasta do repositório bleachbit> app/lib/bleachbit-data.json
# Só entram ações "delete" com caminhos do Windows (file, glob, walk.files, walk.all, walk.top).
# Registro, ini, json, sqlite e comandos especiais ficam de fora.
import json, os, re, sys
import xml.etree.ElementTree as ET
import polib

src, out = sys.argv[1], sys.argv[2]
LANGS = {'pt': 'pt_BR', 'es': 'es', 'ja': 'ja', 'ru': 'ru', 'ko': 'ko'}
SKIP_CLEANERS = {'deepscan', 'localizations'}
# opções que o Day of Judgement já faz sozinho (evita clones)
NATIVE = {('google_chrome', 'cache'), ('microsoft_edge', 'cache'), ('brave', 'cache'), ('opera', 'cache'), ('firefox', 'cache'),
          ('discord', 'cache'), ('vscode', 'cache'), ('windows_explorer', 'thumbnails'), ('chromium', 'cache')}
SEARCH = {'file', 'glob', 'walk.files', 'walk.all', 'walk.top'}

po = {}
for l, f in LANGS.items():
    p = os.path.join(src, 'po', f + '.po')
    po[l] = {e.msgid: e.msgstr for e in polib.pofile(p) if e.msgstr and not e.obsolete and 'fuzzy' not in e.flags}


# traduções que ainda faltam nos .po do BleachBit (feitas para o Day of Judgement)
EXTRA = {
 'A history of forms entered in websites': {'ja': 'ウェブサイトで入力したフォームの履歴'},
 'AI': {'ja': 'AI', 'ko': 'AI'},
 'Delete LocalStorage, IndexedDB, and other data stored by websites': {'ja': 'ウェブサイトが保存した LocalStorage、IndexedDB などのデータを削除します'},
 'Delete cookies, which store login information, website preferences, and tracking identifiers': {'ja': 'ログイン情報、サイトの設定、追跡用の識別子を保存している Cookie を削除します'},
 'Delete downloaded dependencies and build artifacts': {'ja': 'ダウンロードした依存関係とビルド成果物を削除します', 'ko': '내려받은 의존성과 빌드 결과물을 삭제합니다'},
 'Delete the AI models': {'ja': 'AI モデルを削除します', 'ko': 'AI 모델을 삭제합니다'},
 'Delete the sync data and sign out of the browser': {'ja': '同期データを削除し、ブラウザーからサインアウトします', 'ko': '동기화 데이터를 삭제하고 브라우저에서 로그아웃합니다'},
 'Dependencies will need to be downloaded on the next build.': {'ja': '次回のビルドで依存関係を再ダウンロードする必要があります。', 'ko': '다음 빌드 때 의존성을 다시 내려받아야 합니다.'},
 'Gradle cache': {'ja': 'Gradle キャッシュ', 'ko': 'Gradle 캐시'},
 'IDE cache': {'ja': 'IDE キャッシュ', 'ko': 'IDE 캐시'},
 'Previously open tabs and windows': {'ja': '前回開いていたタブとウィンドウ'},
 'Restores the previous session when the browser next starts': {'ja': '次回ブラウザーを起動したときに前回のセッションを復元するためのデータ'},
 'Saved form entries and search bar history': {'ja': '保存されたフォーム入力と検索バーの履歴'},
 'Site data': {'ja': 'サイトデータ'},
}

def tr(s):
    s = ' '.join((s or '').split())
    d = {'en': s}
    for l in LANGS:
        if s in po[l]: d[l] = po[l][s]
        elif s in EXTRA and l in EXTRA[s]: d[l] = EXTRA[s][l]
    return d

def is_win(os_attr):
    return not os_attr or 'windows' in os_attr

def winpath(p):
    p = (p or '').strip()
    if not p or p.startswith('~') or p.startswith('/') or '$XDG' in p or p.startswith('$HOME'):
        return None
    if not (re.match(r'^%\w+%', p) or re.match(r'^[A-Za-z]:\\', p) or p.startswith('$$')):
        return None
    return p.replace('/', '\\')

cleaners = []
for fn in sorted(os.listdir(os.path.join(src, 'cleaners'))):
    if not fn.endswith('.xml'):
        continue
    root = ET.parse(os.path.join(src, 'cleaners', fn)).getroot()
    cid = root.get('id')
    if cid in SKIP_CLEANERS or not is_win(root.get('os')):
        continue
    vars_ = {}
    for v in root.findall('var'):
        vals = [winpath(x.text) for x in v.findall('value') if is_win(x.get('os'))]
        vals = [x for x in vals if x]
        if vals:
            vars_[v.get('name')] = vals
    running = [r.text.strip() for r in root.findall('running') if r.get('type') == 'exe' and is_win(r.get('os')) and r.text]
    opts = []
    for o in root.findall('option'):
        if (cid, o.get('id')) in NATIVE:
            continue
        acts = []
        for a in o.findall('action'):
            if a.get('command') != 'delete' or a.get('search') not in SEARCH or not is_win(a.get('os')):
                continue
            if a.get('wholeregex') or a.get('nwholeregex'):
                continue
            p = winpath(a.get('path'))
            if not p:
                continue
            used = re.findall(r'\$\$(\w+)\$\$', p)
            if any(u not in vars_ for u in used):
                continue
            act = {'s': a.get('search'), 'p': p}
            if a.get('regex'): act['re'] = a.get('regex')
            if a.get('nregex'): act['nre'] = a.get('nregex')
            if a.get('type'): act['t'] = a.get('type')
            acts.append(act)
        if not acts:
            continue
        w = o.find('warning')
        opt = {'id': o.get('id'), 'label': tr(o.findtext('label')), 'desc': tr(o.findtext('description')), 'acts': acts}
        if w is not None and (w.text or '').strip():
            opt['warn'] = tr(w.text)
        opts.append(opt)
    if not opts:
        continue
    c = {'id': cid, 'label': tr(root.findtext('label')), 'desc': tr(root.findtext('description')), 'opts': opts}
    if vars_: c['vars'] = vars_
    if running: c['running'] = running
    cleaners.append(c)

json.dump({'source': 'https://github.com/bleachbit/bleachbit', 'license': 'GPL-3.0-or-later', 'cleaners': cleaners},
          open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
n_opts = sum(len(c['opts']) for c in cleaners)
miss = {l: sum(1 for c in cleaners for o in c['opts'] for k in ('label', 'desc') if l not in o[k]) for l in LANGS}
print(len(cleaners), 'programas,', n_opts, 'opções; sem tradução:', miss)
