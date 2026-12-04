from pathlib import Path
import json,hashlib,collections
O=Path(__file__).resolve().parent;R=O.parent;A=O/'自动分析';C=O/'待人工审阅'
load=lambda p:json.loads(p.read_text(encoding='utf8'))
nodes={n['id']:n for n in load(A/'条目核对.json')}
checks=[]
for rec in load(A/'源文件指纹.json'):
 p=R/rec['path'];assert hashlib.sha256(p.read_bytes()).hexdigest()==rec['sha256'],p
checks.append('源文件指纹全部一致，原始材料未修改')
count=0
for name in ['冷门兴趣候选','思想对话候选','同一成员兴趣组合','现实关怀候选']:
 for r in load(C/(name+'.json')):
  for x in r.get('items',[r]):
   n=nodes[x['id']];assert n['content'][x['quote_start']:x['quote_start']+len(x['excerpt'])]==x['excerpt'];assert x['title']==n['title'];assert x['author']==n['author'];count+=1
checks.append(f'{count}条候选引用实例均为对应条目连续原文，标题与署名一致')
q=load(C/'问题星空候选.json')
for r in q:assert r['question'] in nodes[r['id']]['content']
checks.append(f'{len(q)}个问题均能回溯原文；剔除书名残片与外部视频标题')
labels=load(A/'全量自动标注.json');assert len(labels)==151
for row in labels:
 for label in row['sources']+row['behaviors']:
  if 'start' in label:assert nodes[row['id']]['content'][label['start']:label['end']]==label['evidence']
assert len(load(A/'主题编码.json'))==151
cross=load(A/'来源行为交叉.json');assert abs(sum(x['fractional_weight'] for x in cross)-151)<1e-8
assert sum(x['count'] for x in load(A/'时间统计.json'))==150
checks+=['151条初标证据偏移检查通过；标签尚未人工确认','主题编码覆盖151条；时间统计150条，1条缺日期','交叉权重总和151，与去重样本对账一致']
(O/'核验记录.json').write_text(json.dumps({'date':'2026-12-04','checks':checks,'limitations':['未取得BGE-M3向量，未完成向量质量及知识跨度验证','全量分类为规则初标，16条AI抽样不等于人工质量验收','日期与同人身份仍需用户确认']},ensure_ascii=False,indent=2),encoding='utf8')
print('\n'.join(checks))
