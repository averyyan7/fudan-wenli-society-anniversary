const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../dist/notebook.js'),'utf8');
const KEY='rixin-notebook-v2';
function setup(saved,legacy={}) {
  const created=[],handlers={},elements={};let fail=false,data=saved,highlights=legacy;
  class Element {
    constructor(){this.hidden=true;this.dataset={};this.style={};this.listeners={};this.attrs={};this.classList={add(){},remove(){},contains(){return false;}};created.push(this);}
    setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}
    addEventListener(k,fn){this.listeners[k]=fn;}append(){}querySelector(){return new Element();}querySelectorAll(){return [];}focus(){}click(){}animate(){}
  }
  const document={getElementById(id){return elements[id] ||= new Element();},createElement(){return new Element();},querySelectorAll(){return [];},addEventListener(k,fn){handlers[k]=fn;},body:new Element()};
  const window={addEventListener(){}};
  const context={window,document,localStorage:{getItem(){return data??null;},setItem(k,v){if(fail)throw Error('quota');data=v;}},setTimeout(){return 1;},clearTimeout(){},requestAnimationFrame(fn){fn();},matchMedia(){return {matches:true};},console};
  vm.runInNewContext(source,context);
  const nodeById={a:{id:'a',title:'甲',author:'分享者',date:'2026-01-01',content:'0123456789abcdefghijklmnopqrstuvwxyz',primary:'人文'},b:{id:'b',title:'乙',author:'分享者',content:'0123456789abcdefghijklmnopqrstuvwxyz',primary:'人文'}};
  const api=window.installNotebook({nodeById,getHighlights:()=>highlights,setHighlights:v=>highlights=v,refreshHighlights(){},openEntry(){},openHighlight(){},deleteHighlight(){}});
  return {api,created,elements,read:()=>JSON.parse(data),getHighlights:()=>highlights,fail:()=>fail=true,toggle(id){handlers.click({target:{closest(sel){return sel==='[data-favorite]'?{dataset:{favorite:id}}:null;}}});}};
}
test('legacy highlights survive migration; favorites toggle independently',()=>{
  const legacy={a:[{id:'highlight-1-4',start:1,end:4,text:'123'}]};const s=setup(null,legacy);
  s.toggle('a');assert.deepEqual(s.read().favorites,['a']);assert.equal(s.read().highlights.a[0].text,'123');
  s.toggle('a');assert.deepEqual(s.read().favorites,[]);assert.equal(s.read().highlights.a.length,1);
});
test('failed write does not claim a favorite or overwrite saved highlights',()=>{
  const s=setup();s.toggle('a');s.fail();s.toggle('b');assert.deepEqual(s.read().favorites,['a']);
  assert.equal(s.api.saveHighlights({a:[{id:'highlight-1-4',start:1,end:4,text:'123',createdAt:1}]}),false);
  assert.deepEqual(JSON.parse(JSON.stringify(s.getHighlights())),{});
});
test('five excerpts render four slots and two pages; restored page stays selected',()=>{
  const entries=[0,2,4,6,8].map((start,i)=>({id:`highlight-${start}-${start+1}`,start,end:start+1,text:String(start),createdAt:i}));
  const s=setup(JSON.stringify({version:2,favorites:['a'],highlights:{a:entries},tab:'highlights',highlightPage:1,introduced:true}));
  const html=s.elements['notebook-panel'].innerHTML;
  assert.equal((html.match(/class="excerpt-slot"/g)||[]).length,4);assert.match(html,/2\/2/);assert.match(html,/打开划线 5/);assert.doesNotMatch(html,/打开划线 1/);
});
test('backup import merges overlapping ranges and retains current favorites',async()=>{
  const s=setup();s.toggle('a');s.api.saveHighlights({a:[{id:'highlight-1-4',start:1,end:4,text:'123',createdAt:1}]});
  const input=s.created.find(el=>el.type==='file');input.files=[{size:100,text:async()=>JSON.stringify({version:2,favorites:['b'],highlights:{a:[{start:3,end:6,text:'345',createdAt:2}]}})}];
  await input.listeners.change();assert.deepEqual(s.read().favorites,['a','b']);assert.equal(s.read().highlights.a.length,1);assert.equal(s.read().highlights.a[0].text,'12345');
  const before=s.read();input.files=[{size:100,text:async()=>JSON.stringify({version:2,favorites:[],highlights:{a:[{start:0,end:999,text:'bad'}]}})}];await input.listeners.change();assert.deepEqual(s.read(),before);
});
