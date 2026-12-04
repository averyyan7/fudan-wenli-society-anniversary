const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const root=path.join(__dirname,'../dist/contest');
let config,materials;for(const name of ['config.js','materials.js']){let x={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,name),'utf8'),x);if(name==='config.js')config=x.window.CONTEST_CONFIG;else materials=x.window.CONTEST_MATERIALS}
const storage=new Map(),els=new Map(),intervals=new Map();let now=0,seq=0;
const element=s=>{if(!els.has(s))els.set(s,{innerHTML:'',textContent:'',className:'',hidden:false,value:'3',close(){},showModal(){}});return els.get(s)};
const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
let code=fs.readFileSync(path.join(root,'app.js'),'utf8').replace('tickInterval=setInterval(tick,250);render();','window.__test={act,tick,pause,slides,render};tickInterval=setInterval(tick,250);render();');
const ctx={window:{CONTEST_CONFIG:config,CONTEST_MATERIALS:materials},document:{querySelector:element,querySelectorAll:()=>[],addEventListener(){},documentElement:{requestFullscreen(){}}},localStorage,Date:{now:()=>now},Math,Number,String,JSON,Array,Set,console,alert:()=>{},confirm:()=>true,setInterval:fn=>{let id=++seq;intervals.set(id,fn);return id},clearInterval:id=>intervals.delete(id)};
vm.runInNewContext(code,ctx);const t=ctx.window.__test,act=t.act;
const state=()=>JSON.parse(storage.get('rixin-contest-v1'));
for(let i=0;i<5;i++)act('next');assert.equal(state().stage,'draw');
const drawn=new Set();
for(let i=0;i<4;i++){
 act('draw');for(const fn of intervals.values())fn();act('draw');let s=state();assert(s.rounds[i].a&&!drawn.has(s.rounds[i].a));drawn.add(s.rounds[i].a);
 act('next');assert.equal(state().stage,'prepare');act('timer:prepare');now+=1100;t.tick();assert.equal(state().rounds[i].timers.prepare,29);act('reset:prepare');assert.equal(state().rounds[i].timers.prepare,30);
 act('next');act('timer:talk');act('slide:1');act('card:0');act('card:1');s=state();assert.deepEqual(s.rounds[i].cards,[0,0]);assert.equal(s.rounds[i].slide,3);act('slide:-1');assert.equal(state().rounds[i].slide,0);
 act('next');act('returnslide');act('backqa');act('timer:qa');now+=1100;t.tick();assert.equal(state().rounds[i].timers.qa,59);
 act('next');assert.equal(state().stage,'sources');act('next');
}
assert.equal(state().stage,'review');assert.equal(drawn.size,4);
act('next');act('voteTimer');now+=1100;t.tick();assert.equal(state().voteRemaining,239);act('next');assert.equal(state().stage,'score');
act('next');assert.equal(state().stage,'award');for(let i=0;i<3;i++)act('reveal');assert.equal(state().revealed,3);act('next');assert.equal(state().stage,'end');
act('penalty:3');assert.equal(state().rounds[3].penalty,3);act('undo');assert.equal(state().rounds[3].penalty,0);act('forfeit');assert(state().rounds[3].forfeit);act('forfeit');
act('redraw');assert.equal(state().stage,'draw');assert.deepEqual(state().rounds[3].cards,[1,1]);
act('backup');assert(state().rounds[3].backup);assert.deepEqual(state().presets[3],config.groups[3].preset);
let persisted=state();persisted.rounds[3].running='talk';storage.set('rixin-contest-v1',JSON.stringify(persisted));
let freshCtx={...ctx,window:{CONTEST_CONFIG:config,CONTEST_MATERIALS:materials}};vm.runInNewContext(code,freshCtx);assert.equal(state().rounds[3].running,null);
console.log('Four rounds, draw, timers, refresh recovery, cards, Q&A, redraw, backup, penalties, vote and awards passed');
