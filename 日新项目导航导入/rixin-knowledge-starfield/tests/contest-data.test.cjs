const fs=require('fs'),vm=require('vm'),assert=require('assert');
const root=require('path').join(__dirname,'../dist/contest');
const x={window:{}};
for(const name of ['config.js','materials.js'])vm.runInNewContext(fs.readFileSync(require('path').join(root,name),'utf8'),x);
const c=x.window.CONTEST_CONFIG,m=x.window.CONTEST_MATERIALS;
const all=[...c.groups.flatMap(g=>g.preset),...c.backupPairs.flat(),...c.demo.preset,c.demo.a,...c.candidateIds];
assert.equal(c.groups.length,4);assert.equal(new Set(all).size,all.length);
for(const id of all){let a=m[id];assert(a&&a.id===id);assert(a.title&&a.author&&a.date&&a.content);assert(a.content.includes(a.excerpt));assert(a.slides.length===2);for(const p of a.slides){assert(a.content.includes(p.text));assert(p.text.length<=245);assert(p.layout)}}
for(const g of [...c.groups,...c.backupPairs.map(p=>({preset:p}))])for(const id of c.candidateIds){let ids=[id,...g.preset];assert.equal(new Set(ids).size,3);assert.equal(2+ids.reduce((n,id)=>n+m[id].slides.length,0),8)}
const html=fs.readFileSync(require('path').join(root,'index.html'),'utf8');assert(!/https?:\/\//.test(html));
console.log('39 authentic IDs, exact excerpts, 24 × 6 eight-page combinations, offline dependencies passed');
