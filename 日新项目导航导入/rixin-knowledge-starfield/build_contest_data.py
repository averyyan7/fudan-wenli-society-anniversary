"""Build the offline contest material pack from the starfield's verified nodes."""
import json
from pathlib import Path

root = Path(__file__).parent
source = json.loads((root.parent / '宇宙策展/自动分析/DATA.json').read_text(encoding='utf-8'))
nodes = {n['id']: n for n in source['nodes']}
groups = [
    ['entry_003', 'entry_009'],  # weather / dragonfly behaviour
    ['entry_031', 'entry_113'],  # collective action / Monopoly
    ['entry_084', 'entry_110'],  # sound / photography
    ['entry_013', 'entry_008'],  # media production / democracy
]
backup = [
    ['entry_097', 'entry_010'],
    ['entry_038', 'entry_117'],
]
demo = ['entry_012', 'entry_017']
demo_a = 'entry_004'
pool = ['entry_006','entry_000','entry_001','entry_002','entry_015','entry_020','entry_021',
        'entry_027','entry_035','entry_036','entry_047','entry_050',
        'entry_051','entry_057','entry_063','entry_067','entry_079','entry_086',
        'entry_090','entry_094','entry_098','entry_102','entry_107','entry_115']
ids = set(sum(groups, []) + sum(backup, []) + demo + [demo_a] + pool)

def pages(content):
    # Exact, contiguous excerpts from the source. No paraphrase or generated claims.
    paragraphs = [p.strip() for p in content.split('\n') if p.strip()]
    chunks = []
    for p in paragraphs:
        if len(p) <= 245:
            chunks.append(p)
        else:
            start = 0
            while start < len(p):
                end = min(start + 245, len(p))
                if end < len(p):
                    cut = max(p.rfind(c, start + 110, end) for c in '。；！？.!?')
                    if cut > start + 110:
                        end = cut + 1
                chunks.append(p[start:end])
                start = end
    chunks = [c for c in chunks if len(c) >= 35]
    if not chunks:
        chunks = [content[:245]]
    return [{'layout':'text','text': c} for c in chunks[:2]] if len(chunks) > 1 else [{'layout':'text','text': chunks[0]}]

materials = {}
for id in sorted(ids):
    n = nodes[id]
    full = n['content'].strip()
    p = pages(full)
    materials[id] = {
        'id': id, 'title': n['title'], 'author': n['author'], 'date': n['date'],
        'discipline': n['tags'][1] if len(n['tags']) > 1 else n['primary'],
        'keyword': n['tags'][1] if len(n['tags']) > 1 else n['title'][:8],
        'content': full, 'excerpt': p[0]['text'], 'images': [], 'sourceUrl': '',
        'slides': p
    }
config = {
    'groups': [{'label': f'第{x+1}组', 'names': ['', ''], 'preset': pair} for x,pair in enumerate(groups)],
    'demo': {'label':'示范', 'names':['',''], 'preset':demo, 'a':demo_a},
    'backupPairs':backup, 'candidateIds':pool,
    'durations':{'prepare':30,'talk':270,'qa':60,'vote':240},
    'voteUrl':'', 'voteQrImage':'',
    'rules':{'silencePenalty':3,'selfConsistency':35,'interdisciplinary':35,'live':30},
    'awards':['最佳乱讲','最佳跨界','人气奖']
}
out = root / 'dist/contest'
out.mkdir(exist_ok=True)
(out/'materials.js').write_text('window.CONTEST_MATERIALS = '+json.dumps(materials,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
(out/'config.js').write_text('window.CONTEST_CONFIG = '+json.dumps(config,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
print(f'{len(materials)} true materials, {len(pool)} candidates, {len(groups)} rounds')
