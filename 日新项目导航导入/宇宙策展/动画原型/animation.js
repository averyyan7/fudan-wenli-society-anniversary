/* === DETERMINISTIC TIMELINE: every frame is a function of absolute time === */
(()=>{'use strict';const D=window.UNIVERSE,$=id=>document.getElementById(id),W=1920,H=1080;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nodes=D.nodes,sorted=[...nodes].sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')),rank=new Map(sorted.map((n,i)=>[n.id,i])),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let time=0,playing=false,last=performance.now(),lastKey='',current=0,renderer,scene,camera,geometry,positions,alpha,canvas=$('stars'),fallback;
const xs=nodes.map(n=>n.position.x),ys=nodes.map(n=>n.position.y),minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys);
const xy=nodes.map(n=>({x:180+(n.position.x-minx)/(maxx-minx)*1560,y:260+(n.position.y-miny)/(maxy-miny)*660}));
const ranks=nodes.map(n=>rank.get(n.id)),colors=nodes.map(()=>D.palette[0]);
/* === REUSE LOCAL THREE.JS, WITH A CANVAS FALLBACK === */
try{renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});renderer.setSize(W,H,false);renderer.setPixelRatio(1);scene=new THREE.Scene();camera=new THREE.OrthographicCamera(0,W,0,H,-10,10);camera.position.z=1;
 positions=new Float32Array(nodes.length*3);alpha=new Float32Array(nodes.length);const rgb=new Float32Array(nodes.length*3);colors.forEach((c,i)=>new THREE.Color(c).toArray(rgb,i*3));geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('opacity',new THREE.BufferAttribute(alpha,1));geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3));
 const material=new THREE.ShaderMaterial({transparent:true,depthTest:false,vertexShader:'attribute float opacity; attribute vec3 color; varying float a; varying vec3 c; void main(){a=opacity;c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_PointSize=11.0;}',fragmentShader:'varying float a; varying vec3 c; void main(){float d=length(gl_PointCoord-vec2(.5));gl_FragColor=vec4(c,a*(1.0-smoothstep(.08,.5,d)));}'});scene.add(new THREE.Points(geometry,material));}
catch(e){const replacement=document.createElement('canvas');replacement.id='stars';replacement.width=W;replacement.height=H;canvas.replaceWith(replacement);canvas=replacement;fallback=canvas.getContext('2d');console.info('Using Canvas fallback');}
const cx=$('connections').getContext('2d');let actual=[];
function indexAt(t){return Math.max(0,D.scenes.findIndex(s=>t>=s.start&&t<s.end));}
function layout(kind,i){const p=xy[i],r=ranks[i],topic=D.theme_names.indexOf(nodes[i].theme);
 if(kind==='intro')return{x:W/2,y:H/2};
 if(kind==='growth')return{x:150+(r%30)*54,y:440+Math.floor(r/30)*74};
 if(kind==='flow')return{x:200+(r%15)*106,y:405+Math.floor(r/15)*46};
 if(kind==='river')return{x:220+(r%38)*39,y:720+Math.sin(r/6)*65+topic*12};
 if(['dialogue','care','keepers','thanks','questions'].includes(kind))return{x:p.x,y:860+(p.y-260)/660*135};
 return p;}
function highlight(s,t){if(s.kind==='rare')return [s.items[Math.min(s.items.length-1,Math.floor((t-s.start)/3))].id];if(s.items)return s.items.map(x=>x.id).filter(Boolean);if(s.examples)return s.examples.map(x=>x.id);return[];}
function draw(s,t){const prev=D.scenes[Math.max(0,current-1)],u=reduced?1:ease((t-s.start)/2),ids=highlight(s,t);cx.clearRect(0,0,W,H);if(fallback)fallback.clearRect(0,0,W,H);actual=[];
 nodes.forEach((n,i)=>{const a=layout(prev.kind,i),b=layout(s.kind,i),p={x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)};actual.push(p);let opacity=s.kind==='intro'?0:s.kind==='title'?ease((t-18)/5):1;if(s.kind==='growth')opacity=ease(((t-25)/12*151-ranks[i])/4);if(['dialogue','care','thanks'].includes(s.kind))opacity*=.65;
 if(renderer){positions[i*3]=p.x;positions[i*3+1]=p.y;alpha[i]=opacity;}else{fallback.globalAlpha=opacity;fallback.fillStyle=colors[i];fallback.beginPath();fallback.arc(p.x,p.y,3,0,Math.PI*2);fallback.fill();}
 if(ids.includes(n.id)){cx.strokeStyle='#ffe7a3';cx.lineWidth=2;cx.beginPath();cx.arc(p.x,p.y,16,0,Math.PI*2);cx.stroke();}});
 if(renderer){geometry.attributes.position.needsUpdate=true;geometry.attributes.opacity.needsUpdate=true;renderer.render(scene,camera);}
 if(ids.length>1&&['identity','dialogue'].includes(s.kind)){const ps=ids.map(id=>actual[nodes.findIndex(n=>n.id===id)]).filter(Boolean);cx.strokeStyle='#ffe7a366';cx.lineWidth=2;cx.beginPath();ps.forEach((p,i)=>i?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y));cx.stroke();}
}
/* === SCRIPTED TEXT, ALL QUOTATIONS KEPT IN content.js === */
function meta(x){return `<div class="meta">${esc(x.date||'日期待考')}　${esc(x.author||'')}</div>`;}
function quote(x){return `<article class="quote">${meta(x)}<blockquote>“${esc(x.text)}”</blockquote><p class="source">${esc(x.title)}</p></article>`;}
function renderText(s,t){let sub=s.kind==='rare'?Math.min(s.items.length-1,Math.floor((t-s.start)/3)):s.kind==='care'?Math.min(1,Math.floor((t-s.start)/7)):0;const key=current+':'+sub;
 if(key!==lastKey){lastKey=key;let h=`<h2>${esc(s.title).replace(/\n/g,'<br>')}</h2>`;let cls=s.kind;
 switch(s.kind){case'intro':case'title':case'ending':cls+=' center';h=`<div class="eyebrow">${s.kind==='title'?'每一条分享，都是一颗星':'日新 · 共同创造的知识世界'}</div><${s.kind==='intro'?'h2':'h1'}>${esc(s.title)}</${s.kind==='intro'?'h2':'h1'}><p class="body">${esc(s.body).replace(/\n/g,'<br>')}</p>`;break;
 case'growth':h+=`<p class="body">${esc(s.body)}</p><div class="numbers"><span id="count">0</span><small>条留下的思考</small></div>`;break;
 case'flow':h+=`<p class="body">${esc(s.body)}</p>`+s.examples.map(x=>`<div class="flow-row"><span class="origin">${esc(x.from)}</span><span class="middle">${esc(x.label)} →</span><span class="destination">${esc(x.to)}</span></div>`).join('');break;
 case'geography':h+=`<p class="body">${esc(s.body)}</p><div class="themes">`+['在故事里重新理解生活','谁被制度看见，谁承担代价','把思考交给AI之后','游戏、网络人格与共同创作'].map(x=>`<span>${x}</span>`).join('')+'</div>';break;
 case'rare':{const x=s.items[sub];h+=`<div class="rare-list"><p class="eyebrow">兴趣岛屿 ${sub+1} / ${s.items.length}</p><p class="large-title">${esc(x.title)}</p>${meta(x)}</div>`;break;}
 case'identity':h+='<div class="columns">'+s.items.map(x=>`<div class="quote"><p class="large-title">${esc(x.title)}</p></div>`).join('')+`</div><p class="reveal-name" id="same-name">${esc(s.body)}</p>`;break;
 case'dialogue':h+='<div class="columns">'+s.items.map(quote).join('')+`</div><p class="conclusion">${esc(s.body)}</p>`;break;
 case'river':h+=`<p class="body">${esc(s.body)}</p><div class="bars">`+s.periods.map(x=>`<div class="bar-wrap"><div class="bar" style="--h:${x.count/x.total*1100}px"></div><p class="bar-label">${x.label}<br>${x.count}/${x.total}条 · ${(x.count/x.total*100).toFixed(1)}%</p></div>`).join('')+'</div>';break;
 case'care':h+=`<div style="max-width:1400px;margin:75px auto">${quote(s.items[sub])}</div>`;break;
 case'questions':h+='<div class="question-list">'+s.items.map(x=>`<p>“${esc(x.text)}”<small>${esc(x.date)}　${esc(x.author)}</small></p>`).join('')+'</div>';break;
 case'keepers':h+='<div class="keepers">'+s.items.map(x=>`<div><blockquote>“${esc(x.text)}”</blockquote><small>${esc(x.author)}</small></div>`).join('')+'</div>';break;
 case'thanks':cls+=' center';h+=`<p class="body">“${esc(s.body)}”</p><p class="credits">${esc(s.credit)}</p>`;break;}
 $('story').className=cls;$('story').innerHTML=h;$('footnote').textContent=s.note||'';}
 const local=t-s.start,remaining=s.end-t;$('story').style.opacity=s.kind==='ending'?ease(local/.7):Math.min(current===0?1:ease(local/.6),ease(remaining/.5));
 if($('count'))$('count').textContent=Math.min(151,Math.floor(clamp((t-25)/12)*151));
 if($('same-name'))$('same-name').style.opacity=ease((local-5)/1.5);
}
function fmt(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');}
function render(){current=time>=180?D.scenes.length-1:indexAt(time);const s=D.scenes[current];draw(s,time);renderText(s,time);$('timeline').value=time;$('clock').textContent=fmt(time)+' / 03:00';$('chapters').value=current;$('play').textContent=playing?'暂停':'播放';}
function seek(t){time=Math.max(0,Math.min(D.duration,t));last=performance.now();render();}
function play(){if(time>=180)time=0;playing=!playing;last=performance.now();render();}
function jump(delta){seek(D.scenes[Math.max(0,Math.min(D.scenes.length-1,current+delta))].start+.01);}
function scale(){const controls=document.querySelector('.deck-controls'),availableHeight=document.body.classList.contains('present')?innerHeight:Math.max(100,innerHeight-controls.offsetHeight-28);const k=Math.min(innerWidth/W,availableHeight/H);$('stage').style.transform=`translate(${(innerWidth-W*k)/2}px,${(availableHeight-H*k)/2}px) scale(${k})`;}
function togglePresentation(){document.body.classList.toggle('present');scale();}
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){$('hint').textContent='浏览器不支持全屏；可使用浏览器自身全屏功能。';}}
/* === ACCESSIBLE PLAYBACK AND REVIEW CONTROLS === */
D.scenes.forEach((s,i)=>{const o=document.createElement('option');o.value=i;o.textContent=fmt(s.start)+' '+s.title.slice(0,15);$('chapters').append(o);});
$('play').onclick=play;$('restart').onclick=()=>{playing=true;seek(0);};$('timeline').oninput=e=>seek(+e.target.value);$('chapters').onchange=e=>seek(D.scenes[+e.target.value].start+.01);$('fullscreen').onclick=fullscreen;$('present').onclick=togglePresentation;
addEventListener('keydown',e=>{if(['INPUT','SELECT'].includes(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();play();}if(e.key==='ArrowRight')jump(1);if(e.key==='ArrowLeft')jump(-1);if(e.key.toLowerCase()==='h')togglePresentation();if(e.key.toLowerCase()==='f')fullscreen();if(e.key==='Escape'){document.body.classList.remove('present');scale();}});
let touchX=null;addEventListener('touchstart',e=>touchX=e.touches[0].clientX,{passive:true});addEventListener('touchend',e=>{if(touchX!==null&&Math.abs(e.changedTouches[0].clientX-touchX)>60)jump(e.changedTouches[0].clientX<touchX?1:-1);touchX=null;},{passive:true});
addEventListener('resize',scale);scale();render();
function tick(now){if(playing){time=Math.min(D.duration,time+(now-last)/1000);if(time===D.duration)playing=false;render();}last=now;requestAnimationFrame(tick);}requestAnimationFrame(tick);
// Stable debug API: enables precise time seeking and repeatable visual checks.
window.player={seek,play,pause:()=>{playing=false;render();},get time(){return time},get playing(){return playing},get state(){return {time,current,nodeCount:nodes.length,positions:actual,renderer:renderer?'three.js':'canvas2d'}}};
if(new URLSearchParams(location.search).has('present')){document.body.classList.add('present');scale();}
})();
