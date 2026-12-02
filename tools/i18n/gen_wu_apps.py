# Gera app/lib/winutil-apps-i18n.json com as descrições dos apps do WinUtil em pt/es/ja/ru/ko (en é o original)
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__)); app = sys.argv[1]
apps = json.load(open(os.path.join(app, 'lib', 'winutil-data.json'), encoding='utf-8'))['apps']
out = {'desc': {}, 'cat': {}}
for l in ['pt', 'es', 'ja', 'ru', 'ko']:
    ns = {}; exec(open(os.path.join(here, f'wu_apps_{l}.py'), encoding='utf-8').read(), ns); T = ns['T']
    assert len(T) == len(apps), (l, len(T), len(apps))
    for a, t in zip(apps, T): out['desc'].setdefault(a['id'], {})[l] = t
CAT = {
 'Browsers': ['Navegadores', 'Navegadores', 'ブラウザー', 'Браузеры', '브라우저'],
 'Communications': ['Comunicação', 'Comunicación', 'コミュニケーション', 'Общение', '커뮤니케이션'],
 'Development': ['Desenvolvimento', 'Desarrollo', '開発', 'Разработка', '개발'],
 'Document': ['Documentos', 'Documentos', 'ドキュメント', 'Документы', '문서'],
 'Games': ['Jogos', 'Juegos', 'ゲーム', 'Игры', '게임'],
 'Microsoft Tools': ['Ferramentas da Microsoft', 'Herramientas de Microsoft', 'Microsoft ツール', 'Инструменты Microsoft', 'Microsoft 도구'],
 'Multimedia Tools': ['Multimídia', 'Multimedia', 'マルチメディア', 'Мультимедиа', '멀티미디어'],
 'Pro Tools': ['Ferramentas avançadas', 'Herramientas avanzadas', 'プロ向けツール', 'Профессиональные инструменты', '전문가 도구'],
 'Selfhosted Tools': ['Servidores próprios', 'Autoalojados', 'セルフホスト', 'Самостоятельный хостинг', '셀프 호스팅'],
 'Utilities': ['Utilitários', 'Utilidades', 'ユーティリティ', 'Утилиты', '유틸리티'],
}
for k, v in CAT.items(): out['cat'][k] = dict(zip(['pt', 'es', 'ja', 'ru', 'ko'], v))
json.dump(out, open(os.path.join(app, 'lib', 'winutil-apps-i18n.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('ok', len(out['desc']), 'apps')
