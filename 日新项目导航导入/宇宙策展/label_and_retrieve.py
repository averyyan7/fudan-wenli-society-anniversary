from pathlib import Path
import json,re,collections,math
from docx import Document
from pypdf import PdfReader
import numpy as np
ROOT=Path(__file__).resolve().parent.parent; O=ROOT/'宇宙策展'; A=O/'自动分析'
def save(n,x): (A/n).write_text(json.dumps(x,ensure_ascii=False,indent=2),encoding='utf8')
nodes=json.loads((A/'条目核对.json').read_text(encoding='utf8')); active=[n for n in nodes if not n['duplicate_of']]
attachments=[]
for p in (ROOT/'分享条目附件汇总').iterdir():
 if p.suffix=='.docx': pages=['\n'.join(q.text for q in Document(p).paragraphs)]
 elif p.suffix=='.pdf': pages=[q.extract_text() or '' for q in PdfReader(p).pages]
 else: continue
 attachments.append({'path':str(p.relative_to(ROOT)),'pages':[{'page':i+1,'text':t} for i,t in enumerate(pages)]})
save('附件文本.json',attachments)
# Rules identify explicit textual evidence, not inferred disciplinary provenance.
sources={
 '书籍与文学作品':r'《[^》]+》.{0,12}(?:书|小说)|(?:读|书籍|这本书|一本书|小说|传记|作家|书中|原著|读书)',
 '学术论文与研究':r'论文|文献|课题组|研究方向|研究表明|学者.{0,8}研究',
 '新闻与社会事件':r'新闻|近日.{0,12}热议|社会事件|局势',
 '影视、音乐与艺术':r'电影|纪录片|音乐|乐队|游戏|视频|播客|展览|看展|艺术作品',
 '课程与讲座':r'讲座|课上|课程|模块课|老师.{0,10}推荐',
 '他人的谈话与分享':r'朋友.{0,10}(?:推荐|交流|讨论)|舍友|和.{1,12}交流|昨天.{0,20}分享|接着这位|读事会',
 '亲身经历与观察':r'我.{0,12}(?:经历|体验|观察|实习|参与|看到|遇到|使用|工作|在读|读了)|自己.{0,8}经历',
 '数字工具与AI对话':r'与\s*ai的对话|和ai聊|问ai|浏览器扩展|记录软件|skill'
}
actions={
 '发现了一个新东西':r'介绍|科普|推荐|安利|有趣的.{0,10}(?:知识|现象|概念)|分享.{0,10}概念',
 '读到了一段好文字':r'一段话|寄语|原文贴|摘取|摘录|节选|读到.{0,10}文字',
 '试着把一件事想明白':r'我认为|我觉得|解释|理解|我的.{0,4}思考|可以说|思考结果',
 '对某件事产生了疑问':r'[？?]|疑问|疑惑',
 '想起了自己的一段经历':r'我.{0,12}(?:经历|体验|实习|小时候|高中的时候)|想起了|回忆|之前.{0,10}我',
 '把两件事联系起来':r'联想|类比|联系起来|这让我想到|与.{1,15}结合|相互.{0,4}关联',
 '看见了世界的某个角落':r'田野|实地|游记|当地|参观|随迁|街头|劳动者|无障碍|视障',
 '对习以为常的事情提出异议':r'反思|批判|质疑|刻板|偏见|陷阱|不平等|歧视|我并不|我不认为',
 '想象事情还可以怎样':r'可以尝试|或许.{0,8}可以|未来.{0,12}可以|可能性|想象力|构想|应该如何',
 '分享一个可用的方法':r'小贴士|小技巧|自学指南|浏览器扩展|记录软件|针法|具体方法'
}
def rule(n,rules):
 out=[]
 for label,pat in rules.items():
  m=re.search(pat,n['content'],re.I)
  if m:
   l=max(0,m.start()-35);r=min(len(n['content']),m.end()+75)
   out.append({'label':label,'evidence':n['content'][l:r],'start':l,'end':r,'status':'规则候选，待人工复核'})
 return out or [{'label':'无法判断','evidence':'未命中明确文本依据','status':'待人工复核'}]
# Pilot review performed before full application. Hand-reviewed by AI, not human gold labels.
pilot={9:('学术论文与研究','发现了一个新东西','有学者经过多组对照实验确定'),11:('亲身经历与观察','想起了自己的一段经历','自己最近培养起来的'),13:('课程与讲座','想象事情还可以怎样','智能媒介概论课上'),17:('书籍与文学作品','对某件事产生了疑问','这种“美”的公共性在哪里'),21:('亲身经历与观察','对某件事产生了疑问','我们维权的边界如何合适'),30:('书籍与文学作品','把两件事联系起来','我们的生活同样在各种制度和系统之下'),38:('亲身经历与观察','对某件事产生了疑问','我们有哪些能力会因此丢失'),50:('他人的谈话与分享','把两件事联系起来','我和一位创业二十多年的学长有过交流'),57:('课程与讲座','发现了一个新东西','知识论课上了解到的'),70:('亲身经历与观察','对习以为常的事情提出异议','借助社团活动的平台'),93:('数字工具与AI对话','分享一个可用的方法','好用的浏览器扩展'),95:('书籍与文学作品','想象事情还可以怎样','家庭可以不与血缘或浪漫爱绑定'),101:('无法判断','无法判断','今天给大家分享一下'),109:('亲身经历与观察','分享一个可用的方法','个人的实习经历'),117:('课程与讲座','试着把一件事想明白','华师大哲学系的一个讲座'),141:('亲身经历与观察','把两件事联系起来','教室里响起了热烈的掌声')}
pil=[]
for i,(s,b,e) in pilot.items():
 n=nodes[i];assert e in n['content'];pil.append({'id':n['id'],'source':s,'behavior':b,'evidence':e,'raw_source_labels':[x['label'] for x in rule(n,sources)],'raw_behavior_labels':[x['label'] for x in rule(n,actions)],'reviewer':'AI语境检查，非人工审核'})
save('分类抽样验证.json',pil)
labels=[]
for n in active:
 s=rule(n,sources);b=rule(n,actions)
 if len(n['content'])<80: s=b=[{'label':'无法判断','evidence':n['content'],'status':'正文不足；附件需独立审阅'}]
 labels.append({'id':n['id'],'sources':s,'behaviors':b,'review_status':'自动初标；未获人工确认'})
save('全量自动标注.json',labels);save('分类规则.json',{'sources':sources,'behaviors':actions})
sc=collections.Counter();bc=collections.Counter();cross=collections.Counter()
for l in labels:
 ss=[x['label'] for x in l['sources']];bb=[x['label'] for x in l['behaviors']];sc.update(ss);bc.update(bb)
 for s in ss:
  for b in bb:cross[s,b]+=1/len(ss)/len(bb)
save('分类分布.json',{'denominator':len(labels),'sources':dict(sc),'behaviors':dict(bc),'interpretation':'多标签命中条目数；百分比不可相加，自动初标不是最终发现'})
save('来源行为交叉.json',[{'source':s,'behavior':b,'fractional_weight':w} for (s,b),w in cross.items()]);assert abs(sum(cross.values())-len(active))<1e-8
themes={
 '把思考交给AI之后':[3,13,20,38,71,74,102,105,106,108,116,117,120,125,134,151],
 '谁被制度看见，谁承担代价':[2,5,15,21,22,50,60,61,64,68,70,77,89,91,100,109,113,118,121,123,124,140,147],
 '在故事里重新理解生活':[1,7,17,18,32,35,40,48,49,52,54,63,79,82,85,86,95,97,98,99,107,112,131,133,152],
 '概念怎样帮助或困住我们':[6,24,27,30,31,33,37,42,55,57,65,88,92,114,129,138,143,144,145,146,149],
 '全球南方与文明的相互观看':[0,8,10,39,41,51,62,69,81,87,115,148],
 '画面、声音与日常空间':[14,23,34,44,53,59,78,83,84,90,94,103,110,111,119,132,135,136,142],
 '游戏、网络人格与共同创作':[46,47,56,58,67,73,75,96,137,150],
 '生命、材料与微小实验':[9,76,80,126,127],
 '让学习与生活更可实践':[4,11,12,16,25,26,28,29,36,43,45,66,72,93,101,122,128,130,139,141]
}
assigned={i:k for k,inds in themes.items() for i in inds};assert len(assigned)==151
for n in active:n['theme']=assigned[int(n['id'].split('_')[1])]
save('主题编码.json',[{'id':n['id'],'theme':n['theme'],'method':'AI按标题和正文语境建议；单一主主题便于时间比较，非向量聚类','evidence':n['title']} for n in active])
period=lambda n: n['date'][:4]+('春' if n['date'][5:7]<'08' else '秋') if n['date'] else '日期缺失'
counts=collections.Counter((period(n),n['theme']) for n in active);den=collections.Counter(period(n) for n in active)
save('主题时间.json',[{'period':p,'theme':t,'count':counts[p,t],'period_total':v,'share':counts[p,t]/v} for p,v in sorted(den.items()) for t in themes])
# Local lexical fallback, explicitly NOT BGE-M3 or semantic embedding.
valid=[n for n in active if n['han_chars']>=150 and not n['id']=='entry_044']
texts=[re.sub(r'\s+','',re.sub(r'https?://\S+','',n['title']+' '+n['content'])).lower() for n in valid]
bags=[collections.Counter(t[i:i+k] for k in [2,3] for i in range(len(t)-k+1)) for t in texts];df=collections.Counter()
for b in bags:df.update(b.keys())
vocab={s:i for i,(s,f) in enumerate((s,f) for s,f in df.items() if 2<=f<=.8*len(valid))};X=np.zeros((len(valid),len(vocab)))
for i,b in enumerate(bags):
 for s,c in b.items():
  if s in vocab:X[i,vocab[s]]=(1+math.log(c))*(1+math.log((1+len(valid))/(1+df[s])))
X/=np.maximum(np.linalg.norm(X,axis=1,keepdims=True),1e-10);sim=X@X.T;np.fill_diagonal(sim,-1)
pairs=[]; rare=[]
for i,n in enumerate(valid):
 top=np.argsort(-sim[i])[:5]; rare.append({'id':n['id'],'mean_top5_lexical_similarity':float(sim[i,top].mean()),'text_chars':n['han_chars']})
 for j in top:
  if i<j:pairs.append({'a':n['id'],'b':valid[j]['id'],'lexical_cosine':float(sim[i,j]),'method':'本地字符TF-IDF召回，不是语义向量'})
save('词面近邻候选.json',sorted(pairs,key=lambda x:-x['lexical_cosine']));save('词面稀疏候选.json',sorted(rare,key=lambda x:x['mean_top5_lexical_similarity']))
questions=[]
for n in active:
 for m in re.finditer(r'[^。！？?\n]{6,240}[？?]',n['content']):
  q=m.group().strip()
  if 'http' in q:continue
  questions.append({'id':n['id'],'title':n['title'],'author':n['author'],'date':n['date'],'raw_date':n['raw_date'],'theme':n['theme'],'question':q,'start':n['content'].index(q,m.start()),'kind':'原文问句；作者自问、修辞问句或引用他人问题须人工区分'})
save('原文问题自动提取.json',questions)
print('labels',len(labels),'questions',len(questions),'attachments',len(attachments));print('distribution',json.dumps({'sources':sc,'behaviors':bc},ensure_ascii=False));print('periods',den)
