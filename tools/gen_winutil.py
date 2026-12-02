# Converte a configuração do WinUtil (Chris Titus Tech, MIT) em dados para o Day of Judgement.
import json, sys, os, shutil
REPO, APP = sys.argv[1], sys.argv[2]
L = lambda f: json.loads(open(os.path.join(REPO, 'config', f), encoding='utf-8-sig').read(), strict=False)
tw, feat, dns, apps, preset = L('tweaks.json'), L('feature.json'), L('dns.json'), L('applications.json'), L('preset.json')

def regop(r):
    v = r.get('Value'); o = r.get('OriginalValue')
    path = r['Path'].replace('HKU:\\', 'Registry::HKEY_USERS\\')
    return {'k': path, 'n': r['Name'], 't': r['Type'], 'v': None if v == '<RemoveEntry>' else v, 'o': None if o == '<RemoveEntry>' else o}

tweaks = []
for k, v in tw.items():
    t = v.get('Type')
    if t in ('Button', 'Combobox'): continue
    if k in ('WPFTweaksRemoveEdge', 'WPFTweaksBlockAdobeNet', 'WPFTweaksDisableBitLocker', 'WPFTweaksRestorePoint'): continue  # perigosos/baixam da internet/já existe no app  # botões (O&O, plano) e combos são tratados em outras cartas
    tweaks.append({'id': k, 'title': v['Content'], 'desc': v.get('Description', ''), 'cat': v['category'].replace('z__', ''), 'toggle': t == 'Toggle',
        'reg': [regop(r) for r in v.get('registry', [])],
        'svc': [{'n': s['Name'], 't': s['StartupType'], 'o': s.get('OriginalType')} for s in v.get('service', [])],
        'run': '\n'.join(v.get('InvokeScript') or []), 'undo': '\n'.join(v.get('UndoScript') or [])})
features = []
for k, v in feat.items():
    c = v.get('category')
    if c not in ('Features', 'Legacy Windows Panels') or k == 'WPFFeatureInstall': continue
    features.append({'id': k, 'title': v['Content'], 'desc': v.get('Description', ''), 'cat': c, 'feat': v.get('feature') or [], 'run': '\n'.join(v.get('InvokeScript') or [])})
applist = [{'id': v['winget'], 'name': v['content'], 'desc': v.get('description', ''), 'cat': v.get('category', ''), 'foss': bool(v.get('foss')), 'link': v.get('link', '')}
           for k, v in apps.items() if v.get('winget') and v['winget'] != 'na']
helpers = open(os.path.join(REPO, 'functions', 'private', 'Set-WinUtilClassicContextMenu.ps1'), encoding='utf-8-sig').read()
json.dump({'tweaks': tweaks, 'features': features, 'dns': dns, 'apps': applist, 'presets': {k: v for k, v in preset.items() if k != 'AppxDefault'}, 'helpers': helpers},
          open(os.path.join(APP, 'lib', 'winutil-data.json'), 'w', encoding='utf-8'), ensure_ascii=False)
os.makedirs(os.path.join(APP, 'assets', 'licenses'), exist_ok=True)
shutil.copy(os.path.join(REPO, 'LICENSE'), os.path.join(APP, 'assets', 'licenses', 'LICENSE-WinUtil.txt'))
print(len(tweaks), 'tweaks', len(features), 'features/panels', len(applist), 'apps', len(dns), 'dns')
