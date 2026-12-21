# Gera app/lib/simplewall-blocklist.json a partir do profile_internal.xml do simplewall (GPL-3.0).
# Uso: python tools/gen_simplewall.py <repositório simplewall> app/lib/simplewall-blocklist.json
import json, sys, ipaddress
import xml.etree.ElementTree as ET
root = ET.parse(sys.argv[1] + '/bin/profile_internal.xml').getroot()
out = {'source': 'https://github.com/henrypp/simplewall', 'license': 'GPL-3.0', 'timestamp': root.get('timestamp'), 'lists': {}}
for it in root.find('rules_blocklist'):
    kind = it.get('name').split('_')[0]
    for r in (it.get('rule') or '').split(';'):
        r = r.strip()
        if not r: continue
        try: ipaddress.ip_network(r, strict=False)
        except ValueError: continue
        out['lists'].setdefault(kind, []).append(r)
for k in out['lists']: out['lists'][k] = sorted(set(out['lists'][k]))
json.dump(out, open(sys.argv[2], 'w'), separators=(',', ':'))
print({k: len(v) for k, v in out['lists'].items()})
