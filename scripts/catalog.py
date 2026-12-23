"""Build a metadata-only catalog from TCGdex. No artwork is downloaded."""
import json,urllib.parse,subprocess,concurrent.futures,os
from pathlib import Path
def api(path):
    return json.loads(subprocess.check_output(['curl','--retry','3','-fsSL','https://api.tcgdex.net/v2/en/'+path]))
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    series=api('series')
    sets={}
    for group in pool.map(lambda g:api('series/'+g['id']),series):
        for item in group['sets']:
            sets[item['id']]=dict(id=item['id'],name=item['name'],group=group['name'],pocket=group['id']=='tcgp',cards=[])
    rarities=api('rarities')
    rarity={}
    for r,batch in zip(rarities,pool.map(lambda r:api('cards?rarity='+urllib.parse.quote(r)),rarities)):
        for card in batch:
            rarity[card['id']]=r
    for card in api('cards'):
        sid=card['id'].removesuffix('-'+card['localId'])
        if sid in sets:
            sets[sid]['cards'].append([card['id'],card['name'],rarity.get(card['id'],'—')])
    catalog=[s for s in sets.values() if s['cards']]
    for s in catalog:s['cards'].sort()
    print(len(catalog),sum(len(s['cards']) for s in catalog),len(rarity))
    assert len(catalog)>190 and len(rarity)>20000
    Path('supabase/functions/oreo-open/catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':')))
