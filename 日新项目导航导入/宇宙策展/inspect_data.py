from pathlib import Path
import json,re,csv,collections,tarfile
from openpyxl import load_workbook
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'宇宙策展'; (OUT/'自动分析').mkdir(exist_ok=True)
def save(n,x): (OUT/'自动分析'/n).write_text(json.dumps(x,ensure_ascii=False,indent=2,default=str),encoding='utf-8')
for p in [ROOT/'rixin-knowledge-starfield/dist/index.html',ROOT/'rixin-online-sync/.sites-checkout/dist/index.html']:
 s=p.read_text(encoding='utf-8'); print('HTML',p,len(s))
 for m in re.finditer(r'(?:const|let|var)\s+(\w+)\s*=\s*([\[{])',s):
  try: obj,end=json.JSONDecoder().raw_decode(s[m.start(2):])
  except: continue
  if len(str(obj))>3000:
   print(m.group(1),type(obj).__name__,len(obj),list(obj)[:12] if isinstance(obj,dict) else str(obj[0])[:700])
   save(('online_' if '.sites-checkout' in str(p) else '')+m.group(1)+'.json',obj)
for p in ROOT.glob('日新库/*.csv'):
 rows=list(csv.DictReader(p.open(encoding='utf-8-sig')));save(p.stem+'.json',rows);print('CSV',p.name,len(rows),list(rows[0]))
for p in ROOT.glob('日新库/**/*.xlsx'):
 w=load_workbook(p,data_only=True); sheets=[]
 for sh in w:
  rows=[{'row':i,'values':list(row)} for i,row in enumerate(sh.values,1) if any(v is not None for v in row)]
  sheets.append({'sheet':sh.title,'rows':rows});print('XLSX',p.name,sh.title,sh.max_row,sh.max_column,str(rows[:4])[:1800])
 save(p.stem.strip()+'.json',sheets)
for p in ROOT.rglob('*.tar*'):
 with tarfile.open(p) as t:
  names=[n for n in t.getnames() if re.search(r'\.(npy|npz|parquet|py|json|md)$',n) and 'node_modules' not in n]
  print('ARCHIVE',str(p.relative_to(ROOT)),names[:40])
