from pathlib import Path
import json,re,hashlib,collections,difflib,datetime
from docx import Document
ROOT=Path(__file__).resolve().parent.parent; OUT=ROOT/'宇宙策展'; AUTO=OUT/'自动分析'
def save(n,x): (AUTO/n).write_text(json.dumps(x,ensure_ascii=False,indent=2,default=str),encoding='utf8')
def norm(s): return re.sub(r'[^\w\u4e00-\u9fff]','',str(s or '').replace('.docx','')).lower()
nodes=json.loads((AUTO/'DATA.json').read_text(encoding='utf8'))['nodes']
docs=[]
for p in ROOT.glob('日新库/**/*.docx'):
 d=Document(p); text='\n'.join([p.text for p in d.paragraphs]+['\t'.join(c.text for c in row.cells) for t in d.tables for row in t.rows])
 docs.append({'path':str(p.relative_to(ROOT)),'title':p.stem,'text':text})
save('文档原文.json',docs)
rows=[]
for p in AUTO.glob('日新收集*.json'):
 for s in json.loads(p.read_text(encoding='utf8')):
  for r in s['rows'][1:]:
   v=r['values'];
   if len(v)>5 and v[5] and str(v[5]).strip()!='无': rows.append({'file':str(next(ROOT.glob('日新库/**/'+p.stem.replace('2026春','2026春*')+'.xlsx')).relative_to(ROOT)),'sheet':s['sheet'],'row':r['row'],'share_date':str(v[2] or '')[:10],'input_date':str(v[3] or '')[:10],'author':v[4],'title':v[5]})
save('收集表有效记录.json',rows)
issues=[]
for n in nodes:
 n['raw_date']=n['date']; n['raw_author']=n['author']; n['csv_row']=int(n['id'].split('_')[1])+2
 aliases={0:'留学英国体会到的“中国存在感”',26:'高中生如何自学大学知识',53:'对怀旧文化的思考——从未来的想象、逆托邦到个性',64:'医患僵局——消费主义与高压体系的冲突和信息不对称的信任危机',76:'人类疾病复现的平行窗口：ASD和ADHD小鼠模型的行为检测',77:'反思华工歧视：弱者为何挥刀向更弱者？',91:'史前平等主义——从人类学视角切入'}
 matches=[r for r in rows if norm(r['title'])==norm(aliases.get(int(n['id'].split('_')[1]),n['title']))]
 n['table_matches']=matches
 n['doc_matches']=[d['path'] for d in docs if norm(d['title'])==norm(n['title'])]
 n['date_status']='CSV日期，未获收集表交叉验证'; n['input_date']=None
 if len(matches)==1:
  m=matches[0]; n['input_date']=m['input_date']
  if re.fullmatch(r'20\d\d-\d\d-\d\d',m['share_date']):
   n['date']=m['share_date']; n['date_status']='收集表分享日期'
   if n['date']!=n['raw_date']: issues.append({'id':n['id'],'type':'日期差异','raw':n['raw_date'],'proposed':n['date'],'evidence':m})
  if n['id']=='entry_005': n['author']=m['author'];issues.append({'id':n['id'],'type':'作者字段修复建议','raw':n['raw_author'],'proposed':n['author'],'evidence':m})
 if not n['date'] or n['date']<'2024': n['date_status']='缺失或异常，不进入时间统计';n['date']=None
 n['duplicate_of']=None
 for prev in nodes[:int(n['id'].split('_')[1])]:
  sim=difflib.SequenceMatcher(None,n['content'],prev['content'],autojunk=False).ratio() if n['author']==prev['author'] else 0
  if sim>.95:
   n['duplicate_of']=prev['id'];issues.append({'id':n['id'],'type':'近重复，分析视图合并建议','canonical':prev['id'],'text_similarity':sim});break
 # Preserve source text; strip only obvious metadata lines in an additional count field.
 lines=[s for s in n['content'].splitlines() if not re.match(r'^\s*(分享人[:：]|#[^ ]*$|【.{1,10}】\s*$|https?://\S+\s*$)',s)]
 n['body_for_count']='\n'.join(lines);n['nonspace_chars']=len(re.sub(r'\s','',n['body_for_count']));n['han_chars']=len(re.findall(r'[\u4e00-\u9fff]',n['body_for_count']))
save('条目核对.json',nodes);save('数据问题.json',issues)
active=[n for n in nodes if not n['duplicate_of']]
monthly=collections.Counter(n['date'][:7] for n in active if n['date']);c=0;times=[]
for month,count in sorted(monthly.items()): c+=count;times.append({'month':month,'count':count,'cumulative':c})
save('时间统计.json',times)
summary={'raw_records':len(nodes),'provisional_unique':len(active),'raw_author_strings':len(set(n['raw_author'] for n in nodes)),'clean_author_strings':len(set(n['author'] for n in active)),'nonspace_body_characters':sum(n['nonspace_chars'] for n in active),'han_characters':sum(n['han_chars'] for n in active),'dated_records':sum(bool(n['date']) for n in active),'table_matched':sum(len(n['table_matches'])==1 for n in active),'doc_count':len(docs),'collection_rows_with_titles':len(rows),'missing_fields':{k:sum(not n[k] for n in active) for k in ['title','author','date','content']}}
save('基础统计.json',summary)
save('源文件指纹.json',[{'path':str(p.relative_to(ROOT)),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in ROOT.rglob('*') if p.is_file() and '宇宙策展' not in p.parts and '.git' not in p.parts and p.suffix.lower() in ['.csv','.xlsx','.docx','.jpg','.html','.js','.css']])
unmatched=[r for r in rows if not any(r in n['table_matches'] for n in nodes)];save('收集表未入CSV.json',unmatched)
print(json.dumps(summary,ensure_ascii=False));print(json.dumps(issues,ensure_ascii=False,indent=2));print('UNMATCHED',len(unmatched)); print('MONTHS',times)
