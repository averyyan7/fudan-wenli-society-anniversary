/**
 * 独立的日新分享卡片排版组件。只创建 DOM，不连接分享路由、不生成文件。
 * entry: { sharedAt, sharer, title, content, repostedAt }
 * 真实项目可在点击“分享”后的预览层中调用 createShareCard(entry)。
 * sharedAt / sharer 是原分享条目的字段；repostedAt 才是本次转发发生的时间。
 * 此版本没有绑定点击事件、二维码跳转或下载能力。
 */
(function (global) {
  'use strict';
  const svgNS = 'http://www.w3.org/2000/svg';
  // 非扫码图形：只作为参考 SVG 中二维码位置的占位，不会指向任何网址。
  const qrBlocks = [
    [4,0],[5,0],[4,1],[5,2],[3,3],[4,3],[5,3],[7,3],[8,3],
    [3,4],[5,4],[7,4],[8,4],[4,5],[6,5],[7,5],[8,5],
    [3,6],[4,6],[6,6],[7,6],[8,6],[4,7],[5,7],[8,7],
    [3,8],[5,8],[6,8],[8,8]
  ];
  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function mockQr() {
    const wrap = node('div', 'share-card__qr');
    wrap.setAttribute('aria-label','二维码占位图形，尚未配置链接');
    const svg = document.createElementNS(svgNS,'svg');
    svg.setAttribute('viewBox','0 0 9 9');
    svg.setAttribute('aria-hidden','true');
    function rect(x,y,w,h,fill='#000') {
      const r=document.createElementNS(svgNS,'rect');
      Object.entries({x,y,width:w,height:h,fill}).forEach(([k,v])=>r.setAttribute(k,v));
      svg.appendChild(r);
    }
    function eye(x,y){
      const outline=document.createElementNS(svgNS,'path');
      outline.setAttribute('fill-rule','evenodd');
      outline.setAttribute('d',`M${x},${y}h4.2v4.2h-4.2z M${x+.8},${y+.8}v2.6h2.6v-2.6z`);
      svg.append(outline);rect(x+1.5,y+1.5,1.2,1.2);
    }
    eye(0,0);eye(4.8,0);eye(0,4.8);
    [[5,5],[7.8,5],[6.3,6.3],[5,7.8],[7.8,7.8]].forEach(([x,y])=>rect(x,y,1.1,1.1));
    wrap.appendChild(svg);
    return wrap;
  }
  function firstPresent(...values) {
    return values.find(value => value !== undefined && value !== null && String(value).trim() !== '');
  }
  function displayName(value) {
    if (value && typeof value === 'object') {
      return firstPresent(value.name, value.displayName, value.nickname);
    }
    return value;
  }
  function originalSharedAt(entry) {
    return firstPresent(
      entry.originalSharedAt,
      entry.original?.sharedAt,
      entry.original?.shareTime,
      entry.sourceEntry?.sharedAt,
      entry.sourceEntry?.shareTime,
      entry.sharedAt,
      entry.shareTime,
      entry.createdAt,
      entry.date
    ) || '时间未提供';
  }
  function originalSharer(entry) {
    return firstPresent(
      displayName(entry.originalSharer),
      displayName(entry.original?.sharer),
      displayName(entry.sourceEntry?.sharer),
      displayName(entry.sharer),
      displayName(entry.author),
      displayName(entry.original?.author),
      displayName(entry.sourceEntry?.author),
      displayName(entry.user)
    ) || '匿名';
  }
  function createShareCard(data) {
    if (!data || typeof data !== 'object') throw new TypeError('createShareCard(data) 需要内容对象');
    const card=node('article','share-card');
    if(String(data.content||'').length>320)card.dataset.length='long';
    card.setAttribute('aria-label',`日新星空分享卡片：${data.title||'未命名分享'}`);
    const header=node('header','share-card__header');
    const roof=node('img','share-card__roof');roof.src='./assets/roof.png';roof.alt='';
    roof.setAttribute('aria-hidden','true');
    const intro=node('p','share-card__intro');
    intro.append(document.createTextNode(`${originalSharedAt(data)}，${originalSharer(data)}\n在复旦文理学社关注：`));
    const title=node('h2','share-card__title',data.title||'未命名分享');
    const lead=node('p','share-card__lead','TA写道：');
    header.append(roof,intro,title,lead);
    const body=node('div','share-card__body',String(data.content||''));
    const footer=node('footer','share-card__footer');
    const resurfaced=node('p','share-card__resurfaced',`我在${data.repostedAt||'今天'}读到了TA的这篇分享。\n我觉得这些思考依然值得被看见。`);
    const label=node('p','share-card__qr-label','扫描二维码进入学社星空\n让曾经发生的思考不再被遗忘');
    footer.append(resurfaced,mockQr(),label);
    card.append(header,body,footer);
    const titleLength=Array.from(String(data.title||'')).length;
    if (titleLength > 14) card.dataset.titleSize='small';
    if (titleLength > 22) card.dataset.titleSize='tiny';
    if (titleLength > 32) card.dataset.titleSize='micro';
    document.fonts.ready.then(()=>requestAnimationFrame(()=>fitShareCard(card)));
    return card;
  }
  async function fitShareCard(card){
    if(!card.isConnected)return;
    await document.fonts.ready;
    const title=card.querySelector('.share-card__title'),lead=card.querySelector('.share-card__lead');
    let size=parseFloat(getComputedStyle(title).fontSize);
    while(size>24&&(title.getBoundingClientRect().bottom>lead.getBoundingClientRect().top-30||title.scrollWidth>title.clientWidth+1)){
      size-=1;title.style.fontSize=size+'px';
    }
    const intro=card.querySelector('.share-card__intro');
    let introSize=32;
    while(introSize>20&&intro.getBoundingClientRect().bottom>title.getBoundingClientRect().top-24){intro.style.fontSize=(--introSize)+'px';}
  }
  global.fitShareCard=fitShareCard;
  global.createShareCard=createShareCard;
})(window);
