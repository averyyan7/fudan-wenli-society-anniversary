from pathlib import Path
import json,re,collections,datetime,html
O=Path(__file__).resolve().parent; A=O/'自动分析'; C=O/'待人工审阅';C.mkdir(exist_ok=True)
load=lambda n:json.loads((A/n).read_text(encoding='utf8'))
nodes=load('条目核对.json'); themes={r['id']:r['theme'] for r in load('主题编码.json')}
def excerpt(n,needle=None):
 paras=[p.strip() for p in n['content'].split('\n') if len(p.strip())>30 and not p.startswith('http')]
 p=next((p for p in paras if needle and needle in p),paras[0] if paras else n['content'])
 # Contiguous source excerpt; never stitch sentences or silently correct source errors.
 if len(p)>320:
  k=p.find(needle) if needle else 0;start=max(0,k-35);p=p[start:start+320]
 return p
def item(i,reason,needle=None):
 n=nodes[i];q=excerpt(n,needle);assert q in n['content']
 return {'id':n['id'],'title':n['title'],'author':n['author'],'date':n['date'],'raw_date':n['raw_date'],'date_status':n['date_status'],'theme':themes[n['id']],'excerpt':q,'quote_start':n['content'].index(q),'source_csv_row':n['csv_row'],'documents':n['doc_matches'],'table_evidence':n['table_matches'],'reason':reason,'review_status':'AI策展建议；待人工审阅','human_decision':None}
rare_specs=[(9,'蜻蜓会把旋转风扇误认成同类；来自具体行为实验，适合以反直觉现象引出兴趣岛屿。','风扇'),(11,'钩织把接受信息转向亲手制造；可连接“分享也是输出”的共同体线索。','输出型'),(34,'墓室天花板上的厕所、古人与今人共用戈壁，使历史从抽象年代落到观看经验。','厕'),(45,'把说话的停顿、重叠与接话变成研究对象；从日常交流看到细密的规则。','停顿'),(46,'游戏里不同社会身份拥有不同字体，玩游戏又通向真实修道院旅行。','字体'),(56,'画图软件中的网络表情进入现代人的精神肖像。','Wojak'),(73,'跑团视觉小说成为理解现实的入口；不用仅按娱乐类型理解。','干扰'),(76,'从人的行为到小鼠实验指标，展示实验操作背后的翻译过程。','转化'),(80,'化学兴趣来自晶体、颜色与比喻，保留“知识好奇”感官层面的趣味。','魔法'),(126,'从日常照明进入材料与技术史。','蓝光'),(127,'北极星与“太一”把天文观测和古代思想连接起来。','太一'),(130,'宗教史中的陌生知识，需保留原作者解释，避免奇观化。','巫毒')]
rare=[item(*s) for s in rare_specs]
pair_specs=[
 (30,113,'时间的回响','同一个大富翁问题，一端是研究生轮转中的信息竞争，一端是玩家尝试救济与合作规则；并置后，问题由“人为何逐利”转成“规则能否改写”。','最小阻力路径','社会救济'),
 (38,105,'经验与理论','从入学后对能力流失的焦虑，到“心灵延展”与认知责任，理论回应了焦虑的边界，但不能说两人发生过直接交流。','我们有哪些能力','认知责任'),
 (23,119,'时间的回响','两位成员相隔一年从恐怖片看见被忽略者：一端追问法律缺位，另一端讨论伤痛记忆与社会失语。','法律','失语'),
 (70,103,'学科的相遇','公益实践追问谁能进入艺术馆，艺术行业讲座追问资金与观众如何维系艺术馆；把审美空间的可及性与制度条件放在一起。','视障伙伴','观众'),
 (61,121,'经验与理论','随迁家庭的教育路径与向上流动后的社群断裂，分别照见教育门槛和跨越门槛的代价；不能概括所有随迁家庭。','升学路径','断裂'),
 (4,97,'经验与理论','从面对死亡时保留联结的仪式，到节日令时间可被共同感知；两者都在追问仪式如何承载关系。','仪式','仪式'),
 (31,141,'学科的相遇','博弈论中的共同信号，与课堂第二声掌声的阈值，给“如何让交流开始”两个不同机制的解释；不把焦点模型等同于阈值模型。','协调','第二'),
 (33,143,'观点的对话','本质主义提醒分类不可避免而边界要反思，宗族条目要求概念满足具体条件；并置为如何负责任地命名，而非简单支持/反对分类。','边界','共财'),
 (84,142,'学科的相遇','器乐与自然写作都让非人的环境成为可感知的世界；从倾听走到阅读。','自然','亲近'),
 (17,128,'经验与理论','青年小说的语言与公共性疑问，和述愿/述行语的理论视角可以互相照亮；不是已验证的文学解释。','公共性','述愿'),
 (55,149,'观点的对话','一条质疑社会学走向实证与科学主义，另一条展示科学事实的装置条件；都反思“客观”，但论证对象与立场不能混同。','实证主义','装置'),
 (10,87,'时间的回响','亚非团结的宏观兴衰与非洲城市青年在地政治，为同一段历史补上不同尺度。','亚非团结','在地'),
 (94,110,'观点的对话','摄影艺术性的当下疑问，与彩色摄影曾被视为商业、粗俗的历史，提示艺术边界本身会变化。','艺术性','偏见'),
 (48,49,'原文明确接续','第二条明确写到昨天的分享提及黑塞，是实际阅读与回应的证据，不能包装成算法发现的巧合。','黑塞','昨天'),
 (116,117,'原文明确接续','后一条明确注明接着xby于10月9日的分享，从AI生产率问题转向人文社科方法的限度；推荐优先展现真实交流。','研究问题','接着这位'),
 (7,95,'时间的回响','从小说中割裂却维系的夫妻关系，到共同生活与照料形成的家庭；文学提供了重新想象家庭的两种入口。','生活理想','长期照料'),
 (61,124,'观点的对话','面对教育资源不足，一条强调家庭教育资本，另一条反思“缺乏重视”是否是生存条件限制；并置能迫使我们更审慎地描述他人。','教育资本','生存理性')]
pairs=[]
for a,b,k,r,qa,qb in pair_specs:
 ia=item(a,r,qa);ib=item(b,r,qb);gap=abs((datetime.date.fromisoformat(ia['date'])-datetime.date.fromisoformat(ib['date'])).days) if ia['date'] and ib['date'] else None
 pairs.append({'kind':k,'reason':r,'days_apart_provisional':gap,'items':[ia,ib],'actual_reply':k=='原文明确接续','human_decision':None})
spans=[]
for a,b,r in [(0,75,'留学日常与共同创作跑团世界'),(8,115,'民主理论动态与政治秩序的历史比较'),(39,88,'反动女权主义与中文互联网左翼'),(27,92,'道德标准与心理防御机制'),(46,111,'中世纪手抄本游戏与冰岛后摇'),(72,96,'记录软件与视错觉游戏'),(15,51,'衰退时代的生活与政治人格研究'),(33,61,'本质主义概念与随迁家庭调研'),(49,108,'黑塞的文学世界与AI工具技巧'),(54,127,'审美经验与北极星的思想史')]:
 same=nodes[a]['author']==nodes[b]['author'];spans.append({'items':[item(a,r),item(b,r)],'reason':r,'identity_status':'相同原始署名，仍非实名身份核验' if same else '署名含同名部分，待确认是否同一人；不合并人数','distance':None,'distance_status':'原始高维向量缺失，未计算知识跨度；仅内容并置候选','human_decision':None})
soc=[(2,'从娱乐文化看见被忽视的女性劳动。','女性劳动'),(15,'在宏观经济叙述中追问被省略的个体苦难。','被省略'),(21,'把消费者权利与骑手惩罚并置，适合留下未封闭的问题。','边界'),(22,'技术安全的代价是否转移给他人。','决策权'),(30,'在竞争环境中仍然寻找合作的可能。','合作'),(61,'志愿服务与调研让升学路径的制度条件变得具体。','升学路径'),(64,'从医患双方处境理解互不信任；保留为历史观点。','信任'),(68,'童话角色背后是劳动者的身体与生活。','制造快乐'),(70,'由视障观展出发，反思以健全者为中心的无障碍建设。','视障伙伴'),(77,'大众动画与劳工历史相遇，反思弱者之间的排斥。','排华'),(86,'文学质问以精神自由之名对他人苦难保持冷漠。','冷漠'),(89,'田野著作把基层社会变迁放回具体生活。','农民'),(95,'以长期照料和承诺重新理解家庭。','长期照料'),(100,'对零工生活保持理解，避免用单一“躺平”标签解释。','劳动'),(109,'实习经验转成对劳动者的关怀；正式展示只选关怀语句，具体法律说法需另行核验。','维护权益'),(121,'教育流动不只意味着成功，也可能意味着社群断裂。','断裂'),(124,'把“有没有选择的条件”置于“作出了什么选择”之前。','选择的条件'),(141,'第二声掌声让参与发生，能自然接入对维护交流空间者的感谢。','第二')]
social=[item(*s) for s in soc]
# Select explicit, unaltered question sentences from diverse texts. No inferred questions mixed in.
pool=load('原文问题自动提取.json');qids=[17,21,22,27,33,35,37,38,53,61,70,71,92,94,95,97,105,106,107,113,118,122,124,132,145,151]
questions=[]
for i in qids:
 qs=[q for q in pool if q['id']==nodes[i]['id'] and len(q['question'])<=180]
 for q in qs[:2]:
  q.update(review_status='AI筛选原文问句；待人工核对提问主体及语境',human_decision=None);questions.append(q)
questions=questions[:45]
questions=[q for q in questions if not (q['id']=='entry_145' or (q['id']=='entry_094' and 'AI获奖' in q['question']) or (q['id']=='entry_035' and '为什么' in q['question']) or (q['id']=='entry_071' and q['question']=='不知大家是否也会有这样的感受？'))]
for q in questions:
 if q['id']=='entry_035':q['question']='什么是“喜欢”?';q['start']=nodes[35]['content'].index(q['question'])
 q['kind']='原文明确提问（含解释性设问）；非归纳问题意识'
for name,data in [('冷门兴趣候选',rare),('思想对话候选',pairs),('同一成员兴趣组合',spans),('现实关怀候选',social),('问题星空候选',questions)]:
 (C/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
def card(x):
 s=f"**{x['id']}｜{x['title']}**\n\n署名：{x['author']}；分析日期：{x['date'] or '缺失'}；CSV原日期：{x['raw_date'] or '缺失'}；主题：{x['theme']}。\n\n> "+x['excerpt'].replace('\n','\n> ')+f"\n\n依据：{x['reason']}\n\n定位：扩展Tag CSV 第{x['source_csv_row']}条物理记录序号（含表头，非文本行号）；原文字符偏移 {x['quote_start']}；"+'、'.join(x['documents'])+'。\n'
 if x['table_evidence']: s+='收集表：'+'；'.join(f"{v['file']} / {v['sheet']} / 第{v['row']}行（分享{v['share_date']}，填写{v['input_date']}）" for v in x['table_evidence'])+'。\n'
 return s+'\n人工决定：□保留 □调整 □不使用　备注：________\n\n'
md='# 《我们的日新宇宙》候选素材审阅册\n\n本册仅供内部审阅。全部推荐理由为AI策展解释，不冒充人工审定；引文均为存档正文的连续片段，原有错字未改。日期采用收集表核对建议，冲突仍待确认。候选数量不代表最终上屏数量。\n\n'
for title,data in [('冷门兴趣（12条内容候选；非高维密度结论）',rare),('思想对话（17组）',pairs),('同一成员兴趣组合（10组；无高维距离）',spans),('今天仍值得重读（18条；需人工审阅）',social)]:
 md+='## '+title+'\n\n'
 for i,x in enumerate(data,1):
  md+=f'### {i}\n\n'
  if 'items' in x:
   md+=x.get('kind',x.get('identity_status',''))+'。'+x['reason']+'\n\n'
   if 'distance_status' in x:md+=x['distance_status']+'。\n\n'
   for y in x['items']:md+=card(y)
  else:md+=card(x)
md+=f'## 问题星空（{len(questions)}个原文问句）\n\n这些是原文明确问句，未加入根据正文归纳的问题意识；仍需人工区分作者追问、设问与引用。\n\n'
for q in questions: md+=f"- **{q['id']}｜{q['title']}** — {q['author']}，{q['date']}；主题：{q['theme']}；正文偏移 {q['start']}\n\n  > {q['question']}\n\n"
(C/'候选素材审阅册.md').write_text(md,encoding='utf8')
print({'rare':len(rare),'pairs':len(pairs),'spans':len(spans),'social':len(social),'questions':len(questions)})
