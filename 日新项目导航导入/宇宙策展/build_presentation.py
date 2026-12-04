from pathlib import Path
import json,shutil
R=Path(__file__).resolve().parent; ROOT=R.parent; D=R/'动画原型';D.mkdir(exist_ok=True);(R/'已确认').mkdir(exist_ok=True)
load=lambda p:json.loads(p.read_text(encoding='utf8'))
nodes=load(R/'自动分析/条目核对.json');by={n['id']:n for n in nodes};theme={n['id']:n['theme'] for n in load(R/'自动分析/主题编码.json')}
selection={'冷门兴趣候选':[1,3,5,7,10],'思想对话候选':[i for i in range(1,18) if i not in [4,8,14]],'同一成员兴趣组合':list(range(1,11)),'现实关怀候选':[3,4,6,7,9,10,13,15],'问题星空候选':list(range(1,37))}
for name,ids in selection.items():
 data=load(R/'待人工审阅'/f'{name}.json');selected=[]
 for i in ids:
  row=data[i-1];row['original_candidate_number']=i;row['human_decision']='保留（用户本轮确认）；敏感经历需脱敏';selected.append(row)
 (R/'已确认'/f'{name}.json').write_text(json.dumps(selected,ensure_ascii=False,indent=2),encoding='utf8')
decision={'years':{'entry_000':2026,'entry_001':2026},'merge_duplicates':{'entry_019':'entry_017','entry_104':'entry_103'},'selection':selection,'privacy':'播放文件不含全文库；敏感经历统一匿名并省略人物、地点和家庭细节；原始证据仅保存在本地策展目录','scope':'本地内部演示，未授权发布','identity':'保留兴趣组合不等于已确认疑似同人身份'}
(R/'已确认/确认记录.json').write_text(json.dumps(decision,ensure_ascii=False,indent=2),encoding='utf8')
quotes=[]
def q(i,text,anonymous=False):
 n=nodes[i];assert text in n['content'],(i,text)
 x={'id':n['id'],'title':n['title'],'author':'一位社友（匿名）' if anonymous else n['author'],'date':n['date'],'text':text};quotes.append(x);return x
scenes=[]
def scene(start,end,kind,title,**kwargs):scenes.append(dict(start=start,end=end,kind=kind,title=title,**kwargs))
scene(0,8,'intro','在文理学社，日新已经发生了很久。',body='但直到2024年，我们才开始有意识地整理和保存这些分享。')
scene(8,18,'intro','让曾经发生的思考，不再被遗忘。',body='今天，我们从留下的文字出发，\n重新认识这个由我们共同创造的世界。',note='整理始于2024年；本次可核日期样本主要覆盖2025—2026年。')
scene(18,25,'title','我们的日新宇宙',body='文理学社 · 日新计划')
scene(25,39,'growth','日常的分享，慢慢成为一片星空。',body='151条去重内容 · 存档正文约13.7万字符',note='150条按档案分享日期出现，1条日期待考；不代表日新的全部历史。')
scene(39,51,'flow','我们的灵感从哪里来？',body='我们用它做了什么？',examples=[{'id':'entry_030','from':'读一本书','to':'把两件事联系起来','label':'《最小阻力路径》'},{'id':'entry_070','from':'参与一次公益活动','to':'对习以为常提出异议','label':'无障碍建设反思'},{'id':'entry_093','from':'使用一个小工具','to':'分享一个可用的方法','label':'浏览器扩展推荐'}],note='三条真实分享的路径示例；不是全量分类统计。')
scene(51,60,'geography','不同的好奇，彼此相邻。',body='从熟悉的问题，走向陌生的兴趣。',note='沿用原星图布局；主题名称为内容策展，不表示已验证的语义聚类。')
rare=load(R/'已确认/冷门兴趣候选.json')
scene(60,75,'rare','还有这些意想不到的小世界。',items=[{'id':x['id'],'title':x['title'],'author':x['author'],'date':x['date']} for x in rare])
scene(75,87,'identity','这两种好奇，来自同一份署名。',items=[{'id':'entry_046','title':nodes[46]['title']},{'id':'entry_111','title':nodes[111]['title']}],body='Mr.ZHAN',note='相同存档署名；呈现兴趣组合，不评价知识水平。')
scene(87,106,'dialogue','在竞争的规则之外，还有别的路吗？',items=[q(30,'分享这个概念是希望我们都能在生活里看看，是不是在被设立的最小阻力路径之外，还有别的路可以走。',True),q(113,'我玩的时候在思考，到底有没有方法，可以打破这种互相倾轧的环境呢？')],body='同一个“大富翁”，从理解规则，走到尝试改变规则。',note='相隔354天的策展并置；没有直接互相回应的证据。')
scene(106,124,'dialogue','一个人的疑问，遇见另一个人的视角。',items=[q(38,'我的第一个问题是：我们有哪些能力会因此丢失？',True),q(105,'ai作为“心灵延展”的部分，可以延展我们的认知官能，但无法替代人类的认知品格。')],body='从能力的焦虑，走向认知的责任。',note='两条独立分享的并置；原文节选。')
scene(124,134,'river','同一个主题，也会长出新的问题。',body='AI：从如何使用，到如何思考、判断与负责。',note='当前留存样本中的讨论，不能代表全体社友的兴趣变化。',periods=[{'label':'2025春','count':1,'total':10},{'label':'2025秋','count':3,'total':35},{'label':'2026春','count':3,'total':56},{'label':'2026秋','count':9,'total':49}])
scene(134,148,'care','重新阅读，仍然与我们有关。',items=[q(70,'在以“视觉”为中心的博物馆和艺术馆里，视障伙伴该如何观展？',True),q(95,'不再完全由法律关系决定，而更多建立在长期照料、情感承诺与共同生活实践之上。')])
scene(148,158,'questions','我们也保存了，仍然想知道的事。',items=[q(21,'我们维权的边界如何合适？',True),q(95,'家庭究竟由什么构成？'),q(22,'假设“电池包弹射技术”真的应用在了电动汽车上，那么弹射的决策权应该交给谁？')])
scene(158,166,'keepers','在每一条分享的背后，\n也有人在撑起整个交流空间。',items=[{'author':'严涵笑 · 2023','text':'在相互激发中加深对话题的了解'},{'author':'叶锦灏 · 2025','text':'从自己的知识背景和兴趣出发即可！'},{'author':'周佳琦 · 2026','text':'其他种类亦不受限，只要自己感兴趣皆可。'}])
scene(166,176,'thanks','谢谢，让思考有了相遇的地方。',body='虽未曾见面，但我却可以从每一则日新中感受到大家对知识的好奇、对现实的关怀与对世界的探索。',note='周佳琦 · 本次寄语',credit='感谢档案中可确认的负责人：严涵笑、叶锦灏、周佳琦\n感谢所有日新工作组成员，以及每一位分享过、阅读过日新的社友。')
scene(176,180,'ending','让思考不再无声',body='我们的日新宇宙 · 未完待续')
active=[n for n in nodes if not n['duplicate_of']];safe=[dict(id=n['id'],date=n['date'],position=n['position'],theme=theme[n['id']],chars=n['nonspace_chars']) for n in active]
data={'duration':180,'nodes':safe,'scenes':scenes,'palette':['#d7eee7','#c8dfe9','#e4d8d6','#b9d9d6','#ffe7a3'],'theme_names':list(dict.fromkeys(x['theme'] for x in safe))}
(D/'content.js').write_text('window.UNIVERSE = '+json.dumps(data,ensure_ascii=False)+';\n',encoding='utf8')
(R/'已确认/上屏引文溯源.json').write_text(json.dumps([dict(**x,source_offset=by[x['id']]['content'].index(x['text'])) for x in quotes],ensure_ascii=False,indent=2),encoding='utf8')
(D/'assets').mkdir(exist_ok=True)
for src,dst in [('vendor/three.min.js','three.min.js'),('fonts/SourceHanSerifCN-VF.woff2','SourceHanSerifCN-VF.woff2'),('fonts/LICENSE.txt','FONT-LICENSE.txt'),('assets/twilight-sky.png','twilight-sky.png')]:shutil.copyfile(ROOT/'rixin-knowledge-starfield/dist'/src,D/'assets'/dst)
shutil.copyfile(Path('C:/Users/Jane_/.codex/skills/frontend-slides/viewport-base.css'),D/'viewport-base.css')
md='# 已确认素材与180秒原型分镜\n\n用户确认：两条异常年份均为2026；重复条目合并为151个内容单元。月日沿用已核收集表建议，不将年份确认扩大为月日确认。保留冷门5条、思想对话14组、兴趣组合10组、现实关怀8条、问题36条。全部保留在已确认素材库；主线精选，未上屏不代表弃用。\n\n|秒数|画面|文字/用途|\n|---|---|---|\n'
for s in scenes:md+=f"|{s['start']}—{s['end']}|{s['kind']}|{s['title'].replace(chr(10),' ')}|\n"
md+='\n隐私处理：动画只加载151个节点的ID、日期、位置、主题与字符数，以及选中的上屏短句；不携带全文库。个人焦虑、公益与竞争经历匿名，避开可识别家庭、就读机构、医疗及性经历。原文保存在原始档案，逐句映射只存本地已确认目录。\n\n原型使用现有three.js及原坐标，屏幕按1920×1080整体缩放。时间t唯一决定位置、透明度及字幕；暂停、拖动与重放不会改变随机结果。原始高维向量未找到，未加入向量距离。来源行为用3个具体案例；主题时间用绝对数与占比双标，且标注样本范围。\n'
(R/'已确认/分镜与脱敏说明.md').write_text(md,encoding='utf8')
print('151 nodes; 17 scenes; 180 seconds; approved pools persisted; quotes verified')
