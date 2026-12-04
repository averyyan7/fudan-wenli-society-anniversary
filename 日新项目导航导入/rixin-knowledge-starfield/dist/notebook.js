/* Paper notebook: local-only personal data. Entry IDs are permanent source IDs. */
window.installNotebook = function (api) {
  const KEY = 'rixin-notebook-v2';
  const panel = document.getElementById('notebook-panel');
  const trigger = document.getElementById('notebook-trigger');
  const count = document.getElementById('notebook-count');
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone = value => JSON.parse(JSON.stringify(value));
  const node = id => api.nodeById[id];
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let state = {version:2, favorites:[], highlights:clone(api.getHighlights()), tab:'favorites', highlightPage:0, favoriteId:null, introduced:false};
  let storageWarning = false;
  function validHighlights(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid highlights');
    const out = {};
    for (const [id, entries] of Object.entries(value)) {
      if (!node(id)) continue;
      if (!Array.isArray(entries)) throw new Error('invalid entries');
      const ranges = entries.map((item,index) => {
        if (!item || !Number.isInteger(item.start) || !Number.isInteger(item.end) || item.start < 0 || item.end <= item.start || item.end > node(id).content.length) throw new Error('invalid range');
        const text = node(id).content.slice(item.start,item.end);
        if (item.text !== text) throw new Error('source changed');
        return {id:`highlight-${item.start}-${item.end}`,start:item.start,end:item.end,text,createdAt:Number.isFinite(item.createdAt)?item.createdAt:index};
      });
      const sorted = [...ranges].sort((a,b)=>a.start-b.start);
      if (sorted.some((item,index)=>index && item.start < sorted[index-1].end)) throw new Error('overlap');
      out[id] = ranges;
    }
    return out;
  }
  function normalize(raw) {
    if (!raw || raw.version !== 2 || !Array.isArray(raw.favorites)) throw new Error('invalid backup');
    return {version:2, favorites:[...new Set(raw.favorites.filter(id=>typeof id==='string' && node(id)))], highlights:validHighlights(raw.highlights), tab:raw.tab==='highlights'?'highlights':'favorites', highlightPage:Math.max(0,Math.floor(Number(raw.highlightPage)||0)), favoriteId:typeof raw.favoriteId==='string'?raw.favoriteId:null, introduced:!!raw.introduced};
  }
  try { const raw=localStorage.getItem(KEY); if(raw) state=normalize(JSON.parse(raw)); }
  catch { storageWarning=true; }
  // Legacy highlights have no timestamp. Preserve their existing traversal order.
  let legacyIndex=0;
  for(const entries of Object.values(state.highlights)) for(const item of entries) if(!Number.isFinite(item.createdAt)) item.createdAt=legacyIndex++;
  if(Object.values(state.highlights).some(entries=>entries.length)) state.introduced=true;
  api.setHighlights(clone(state.highlights));
  let browseOrder=[...state.favorites];
  let closingTimer, tooltipTarget, tooltipTimer, toastTimer;
  panel.classList.add('book'); panel.setAttribute('aria-label','我的笔记本');
  trigger.title='我的笔记本'; trigger.setAttribute('aria-label','打开我的笔记本'); trigger.setAttribute('aria-controls','notebook-panel');
  const tooltip=document.createElement('div'); tooltip.className='book-tooltip'; tooltip.id='book-tooltip'; tooltip.hidden=true; tooltip.setAttribute('role','tooltip'); document.body.append(tooltip);
  const toast=document.createElement('div'); toast.className='book-toast'; toast.hidden=true; toast.setAttribute('role','status'); document.body.append(toast);
  function notify(text) { clearTimeout(toastTimer); toast.textContent=text; toast.hidden=false; toastTimer=setTimeout(()=>toast.hidden=true,4500); }
  function commit(next) {
    try { localStorage.setItem(KEY,JSON.stringify(next)); state=next; return true; }
    catch { notify('未能保存，请检查浏览器存储空间；可导出备份。'); return false; }
  }
  function saveView() { commit({...state}); }
  function highlights() { return Object.entries(state.highlights).flatMap(([nodeId,items])=>items.filter(()=>node(nodeId)).map(item=>({...item,nodeId}))).sort((a,b)=>a.createdAt-b.createdAt); }
  function hideTooltip() { clearTimeout(tooltipTimer); tooltip.hidden=true; tooltipTarget?.removeAttribute('aria-describedby'); tooltipTarget=null; }
  function showTooltip(target) {
    const entry=node(target.dataset.tip); if(!entry) return;
    hideTooltip(); tooltipTarget=target; target.setAttribute('aria-describedby',tooltip.id);
    tooltip.innerHTML=`${escape(entry.title)}<small>${escape(entry.author || '未标注分享人')}</small>`;
    tooltip.hidden=false;
    const rect=target.getBoundingClientRect(), box=tooltip.getBoundingClientRect();
    tooltip.style.left=Math.max(12,Math.min(innerWidth-box.width-12,rect.left+25))+'px';
    tooltip.style.top=Math.max(12,Math.min(innerHeight-box.height-12,rect.top-box.height-10))+'px';
  }
  const star=`<svg viewBox="0 0 28 28" aria-hidden="true"><path d="m14 2.7 3.5 7.5 8.2 1.1-5.8 5.8 1.3 8.1-7.3-3.9-7.3 3.9 1.4-8.1-6-5.8 8.2-1.1Z"/><path opacity=".38" d="m14.5 3.1 3.1 7.7 7.5.8-5.7 5.5 1.2 7.3-6.8-3.6-6.7 3.6 1.1-7.2-5.5-5.7 8-1.5Z"/><path class="pencil-fill" d="m13.4 7 1.6-1.5m-3 5.5 4-3m-6 5 7-3m-11 4 14-2m-12 4 11-3m-9 5 10-3m-10 5 8-4m-9 6 10-4m-2 3 3-1m-2 3 2-1"/></svg>`;
  const arrow=`<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 22c1-7 4-11 13-11V5l8 8-8 7v-6C10 14 7 17 4 22Z"/><path opacity=".4" d="M5 21c1-6 5-9 12-9m1-6 6 7-6 6"/></svg>`;
  function decorate(paper, entry) {
    paper.dataset.nodeId=entry.id;
    if(!paper.querySelector('[data-favorite]')) paper.querySelector('.detail-stamp').insertAdjacentHTML('beforeend',`<button class="pencil-action" data-favorite="${escape(entry.id)}" type="button">${star}</button><button class="pencil-action" data-share="${escape(entry.id)}" type="button" title="分享卡片" aria-label="分享卡片">${arrow}</button>`);
    syncButtons();
  }
  function syncButtons() {
    document.querySelectorAll('[data-favorite]').forEach(button=>{
      const saved=state.favorites.includes(button.dataset.favorite); button.setAttribute('aria-pressed',String(saved)); button.title=saved?'取消收藏':'收藏'; button.setAttribute('aria-label',button.title);
    });
    const total=state.favorites.length+highlights().length; count.textContent=total; count.hidden=!total;
  }
  function nudge() {
    if(!panel.hidden) { panel.classList.remove('is-pulsing'); requestAnimationFrame(()=>panel.classList.add('is-pulsing')); }
    if(state.introduced) return;
    const next={...state,introduced:true}; commit(next);
    if(panel.hidden) trigger.classList.add('is-nudging');
  }
  function toggleFavorite(id) {
    const exists=state.favorites.includes(id);
    const next={...state,favorites:exists?state.favorites.filter(item=>item!==id):[id,...state.favorites],favoriteId:exists?(state.favoriteId===id?null:state.favoriteId):id};
    if(!commit(next)) return;
    browseOrder=exists?browseOrder.filter(item=>item!==id):[id,...browseOrder.filter(item=>item!==id)];
    render(); syncButtons(); if(!exists) nudge();
  }
  function pager(index,total,kind) {
    return `<nav class="book-pager" aria-label="${kind==='favorite'?'收藏浏览':'划线翻页'}"><button data-page="-1" aria-label="${kind==='favorite'?'上一张':'上一页'}" ${index<=0?'disabled':''}>＜</button><span aria-live="polite">${total?index+1:0}/${total}</span><button data-page="1" aria-label="${kind==='favorite'?'下一张':'下一页'}" ${index>=total-1?'disabled':''}>＞</button></nav>`;
  }
  function render() {
    hideTooltip();
    const list=highlights(), isFavorites=state.tab==='favorites';
    browseOrder=browseOrder.filter(id=>state.favorites.includes(id));
    for(const id of state.favorites) if(!browseOrder.includes(id)) browseOrder.push(id);
    if(!browseOrder.includes(state.favoriteId)) state.favoriteId=browseOrder[0] || null;
    state.highlightPage=Math.min(state.highlightPage,Math.max(0,Math.ceil(list.length/4)-1));
    const position=Math.max(0,browseOrder.indexOf(state.favoriteId));
    let body='';
    if(isFavorites) {
      const visible=[state.favoriteId,...state.favorites.filter(id=>id!==state.favoriteId)].filter(Boolean).slice(0,5);
      const slots=[['18%','25%','-3deg'],['36%','15%','8deg'],['1%','10%','-10deg'],['23%','4%','4deg'],['6%','1%','-4deg']];
      const colors=['#f5eedb','#e7d8ce','#dfe5d8','#e4e3dc','#e9dcbf'];
      body=`<div class="collection-stage">${visible.length?visible.map((id,i)=>{
        const entry=node(id),s=slots[i];
        return `<button class="saved-card ${i===0?'is-current':''}" data-open-favorite="${escape(id)}" data-tip="${escape(id)}" aria-label="打开收藏：${escape(entry.title)}" style="--x:${s[0]};--y:${s[1]};--tilt:${s[2]};--card-color:${colors[i]};z-index:${10-i}"><span class="mini-category">${escape(entry.primary)}</span><span class="mini-title">${escape(entry.title)}</span><span class="mini-author">${escape(entry.author)}</span><span class="mini-lines"></span></button>`;
      }).reverse().join(''):`<div class="book-empty">${star}<b>把喜欢的分享，收进这里</b><span>点击条目上的星星<br>留一张卡片，等下次翻阅</span></div>`}${visible.length?'<div class="collection-pocket"><span>日新 · 收藏</span></div>':''}</div>`;
    } else {
      body=`<div class="excerpt-grid">${Array.from({length:4},(_,i)=>{
        const index=state.highlightPage*4+i,item=list[index];
        if(!item) return '<div class="excerpt-slot" aria-hidden="true"></div>';
        const entry=node(item.nodeId);
        return `<div class="excerpt-slot"><button class="excerpt-open" data-open-highlight="${escape(item.nodeId)}" data-highlight-id="${escape(item.id)}" data-tip="${escape(item.nodeId)}" aria-label="打开划线 ${index+1}：${escape(entry.title)}"><span class="excerpt-number">${String(index+1).padStart(2,'0')}</span><span class="excerpt-text">${escape(item.text)}</span><span class="excerpt-source">——${escape(entry.author || '未标注分享人')} ${escape(entry.date || '未标注时间')}的分享</span></button><button class="excerpt-delete" data-delete-highlight="${escape(item.nodeId)}" data-highlight-id="${escape(item.id)}" title="删除划线" aria-label="删除划线 ${index+1}">×</button></div>`;
      }).join('')}</div>${!list.length?'<div class="book-empty"><b>记下触动你的那一句</b><span>在右侧原文中选中文字<br>划线会留在这本笔记里</span></div>':''}`;
    }
    panel.innerHTML=`<nav class="book-tabs" role="tablist" aria-label="笔记本页签"><button id="book-tab-favorites" role="tab" aria-controls="book-content" aria-selected="${isFavorites}" data-tab="favorites">收藏</button><button id="book-tab-highlights" role="tab" aria-controls="book-content" aria-selected="${!isFavorites}" data-tab="highlights">划线</button></nav><section class="book-page"><header class="book-top"><span class="book-title">${isFavorites?'收藏':'划线'}</span><span class="book-meta">日新 · 我的笔记本</span></header><div class="book-body" id="book-content" role="tabpanel" aria-labelledby="book-tab-${state.tab}">${body}</div><div class="book-bottom">${isFavorites?pager(position,browseOrder.length,'favorite'):pager(state.highlightPage,Math.ceil(list.length/4),'highlight')}</div><footer class="book-foot"><span>保存在此浏览器</span><span><button data-backup="export">导出备份</button> · <button data-backup="import">导入备份</button></span></footer></section>`;
    syncButtons();
    // Fit a whole number of lines; the source footer always has its own row.
    if(!panel.hidden) requestAnimationFrame(()=>panel.querySelectorAll('.excerpt-text').forEach(el=>{const height=el.clientHeight; const line=parseFloat(getComputedStyle(el).lineHeight); el.style.webkitLineClamp=Math.max(1,Math.floor(height/line));}));
  }
  function flip(direction) {
    if(reduced()) return;
    panel.querySelector('.book-page').animate([{transform:`rotateY(${direction>0?-28:28}deg)`,opacity:.4,filter:'brightness(.88)'},{transform:'rotateY(0)',opacity:1,filter:'brightness(1)'}],{duration:440,easing:'cubic-bezier(.2,.7,.2,1)'});
  }
  function openBook() {
    clearTimeout(closingTimer); panel.classList.remove('is-closing'); panel.hidden=false; panel.classList.add('is-opening'); document.body.classList.add('notebook-open'); trigger.setAttribute('aria-expanded','true'); trigger.setAttribute('aria-label','合上我的笔记本'); trigger.classList.remove('is-nudging'); browseOrder=[...state.favorites]; state.introduced=true; saveView(); render();
  }
  function closeBook() {
    hideTooltip(); panel.classList.remove('is-opening'); panel.classList.add('is-closing');
    closingTimer=setTimeout(()=>{panel.hidden=true;document.body.classList.remove('notebook-open');panel.classList.remove('is-closing');},reduced()?0:290);
    trigger.setAttribute('aria-expanded','false'); trigger.setAttribute('aria-label','打开我的笔记本'); trigger.focus({preventScroll:true}); saveView();
  }
  trigger.addEventListener('click',()=>panel.hidden || panel.classList.contains('is-closing')?openBook():closeBook());
  let pointerStartedInBook = false;
  document.addEventListener('pointerdown', event => {
    pointerStartedInBook = panel.contains(event.target);
  }, true);
  document.addEventListener('click', event => {
    if (panel.hidden || panel.classList.contains('is-closing') || document.querySelector('dialog[open]') || panel.contains(event.target) || trigger.contains(event.target) || (event.detail > 0 && pointerStartedInBook)) return;
    // The first outside click closes the book without activating the scene beneath it.
    event.preventDefault();
    event.stopImmediatePropagation();
    closeBook();
  }, true);
  trigger.addEventListener('animationend',()=>trigger.classList.remove('is-nudging'));
  panel.addEventListener('pointerover',event=>{const target=event.target.closest('[data-tip]');if(target&&target!==tooltipTarget) showTooltip(target);});
  panel.addEventListener('pointerout',event=>{if(tooltipTarget&&!tooltipTarget.contains(event.relatedTarget))hideTooltip();});
  panel.addEventListener('focusin',event=>{const target=event.target.closest('[data-tip]');if(target)showTooltip(target);});
  panel.addEventListener('focusout',hideTooltip);
  panel.addEventListener('click',event=>{
    const tab=event.target.closest('[data-tab]');
    if(tab) {state.tab=tab.dataset.tab;saveView();render();flip(1);panel.querySelector(`[data-tab="${state.tab}"]`).focus({preventScroll:true});return;}
    const page=event.target.closest('[data-page]');
    if(page) {
      const step=Number(page.dataset.page);
      if(state.tab==='favorites') {const index=browseOrder.indexOf(state.favoriteId);state.favoriteId=browseOrder[Math.max(0,Math.min(browseOrder.length-1,index+step))];}
      else state.highlightPage=Math.max(0,Math.min(Math.ceil(highlights().length/4)-1,state.highlightPage+step));
      saveView();render();if(state.tab==='highlights')flip(step);
      panel.querySelector(`[data-page="${step}"]:not(:disabled)`)?.focus({preventScroll:true});
      if(state.tab==='favorites') {const target=panel.querySelector('.is-current');if(target)showTooltip(target);}return;
    }
    const favorite=event.target.closest('[data-open-favorite]');
    if(favorite) {const id=favorite.dataset.openFavorite;commit({...state,favoriteId:id,favorites:[id,...state.favorites.filter(x=>x!==id)]});api.openEntry(id);render();return;}
    const marked=event.target.closest('[data-open-highlight]');
    if(marked) {api.openHighlight(marked.dataset.openHighlight,marked.dataset.highlightId);hideTooltip();return;}
    const remove=event.target.closest('[data-delete-highlight]');
    if(remove) {api.deleteHighlight(remove.dataset.deleteHighlight,remove.dataset.highlightId);return;}
    const backup=event.target.closest('[data-backup]');
    if(backup?.dataset.backup==='export') exportBackup();
    if(backup?.dataset.backup==='import') input.click();
  });
  const input=document.createElement('input'); input.type='file';input.accept='application/json,.json';input.hidden=true;document.body.append(input);
  function exportBackup() {const blob=new Blob([JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a');a.href=url;a.download='日新笔记本备份.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  input.addEventListener('change',async()=>{
    try {
      if(!input.files[0])return;
      if(input.files[0].size>10000000)throw new Error('too large');
      const incoming=normalize(JSON.parse(await input.files[0].text()));
      const next=clone(state);next.favorites=[...new Set([...state.favorites,...incoming.favorites])];
      for(const [id,items] of Object.entries(incoming.highlights)) {
        const ranges=[...(next.highlights[id]||[]),...items].sort((a,b)=>a.start-b.start),merged=[];
        for(const item of ranges){const last=merged[merged.length-1];if(last&&item.start<=last.end){last.end=Math.max(last.end,item.end);last.createdAt=Math.min(last.createdAt,item.createdAt);last.id=`highlight-${last.start}-${last.end}`;last.text=node(id).content.slice(last.start,last.end);}else merged.push({...item});}
        next.highlights[id]=merged;
      }
      next.introduced=true;if(!commit(next))return;
      api.setHighlights(clone(state.highlights));api.refreshHighlights();render();notify('已合并导入，现有收藏和划线已保留。');
    }catch{notify('无法导入：请使用日新笔记本备份文件，并确认原文未发生变化。');}finally{input.value='';}
  });
  const dialog=document.createElement('dialog');dialog.className='share-dialog';dialog.setAttribute('aria-labelledby','share-heading');
  dialog.innerHTML='<header class="share-toolbar"><strong id="share-heading">分享卡片</strong><div><button type="button" data-download-share aria-label="下载卡片（在新标签页打开）" title="在新标签页打开下载链接"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg></button><button type="button" data-close-share aria-label="关闭分享卡片" title="关闭"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div></header><div class="share-preview"></div>';
  document.body.append(dialog);let shareReturnFocus;
  function openShare(id,source) {hideTooltip();shareReturnFocus=source;dialog.dataset.entryId=id;const entry=node(id);const card=createShareCard({sharedAt:entry.date,sharer:entry.author,title:entry.title,content:entry.content,repostedAt:'今天'});dialog.querySelector('.share-preview').replaceChildren(card);dialog.showModal();dialog.querySelector('[data-close-share]').focus();}
  function openShareDownload() {
    const card=dialog.querySelector('.share-preview > .share-card');
    if(!card)return;
    const tab=window.open('about:blank','_blank');
    if(!tab){notify('浏览器拦截了新标签页，请允许弹出窗口后重试。');return;}
    const clone=card.cloneNode(true);
    clone.querySelectorAll('[src]').forEach(image=>{image.src=new URL(image.getAttribute('src'),location.href).href;});
    const cssHref=new URL('./share-card.css',location.href).href;
    const title=clone.querySelector('.share-card__title')?.textContent?.trim()||'日新分享卡片';
    const safeTitle=title.replace(/[<>]/g,'');
    tab.document.open();
    tab.document.write('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safeTitle+'</title><link rel="stylesheet" href="'+cssHref+'"><style>html{background:#111a29}body{margin:0;min-width:810px;padding:24px;box-sizing:border-box;display:flex;justify-content:center;align-items:flex-start}.share-card{zoom:1!important}</style></head><body>'+clone.outerHTML+'</body></html>');
    tab.document.close();
    tab.focus();
  }
  dialog.querySelector('[data-close-share]').addEventListener('click',()=>dialog.close());
  dialog.querySelector('[data-download-share]').addEventListener('click',openShareDownload);
  dialog.addEventListener('close',()=>shareReturnFocus?.isConnected && shareReturnFocus.focus({preventScroll:true}));
  dialog.addEventListener('keydown',event=>event.stopPropagation());
  document.addEventListener('click',event=>{const favorite=event.target.closest('[data-favorite]'),share=event.target.closest('[data-share]');if(favorite)toggleFavorite(favorite.dataset.favorite);if(share)openShare(share.dataset.share,share);});
  window.addEventListener('keydown',event=>{if(event.key==='Escape'&&!dialog.open&&!panel.hidden){event.preventDefault();event.stopImmediatePropagation();closeBook();}},true);
  window.addEventListener('resize',()=>{hideTooltip();if(!panel.hidden)render();});
  window.addEventListener('storage',event=>{
    if(event.key!==KEY||!event.newValue)return;
    try{state=normalize(JSON.parse(event.newValue));api.setHighlights(clone(state.highlights));api.refreshHighlights();render();}catch{notify('另一窗口的数据无法读取，当前笔记已保留。');}
  });
  const result={decorate,render,saveHighlights(value){const previousCount=highlights().length;const next={...state,highlights:clone(value)};if(!commit(next)){api.setHighlights(clone(state.highlights));return false;}render();if(highlights().length>previousCount)nudge();return true;}};
  render();if(storageWarning)notify('原有笔记数据暂时无法读取，请保留备份后再操作。');
  return result;
};
