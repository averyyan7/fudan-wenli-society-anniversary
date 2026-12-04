const fs=require('fs'),path=require('path');
const lib='C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1112-737-0_26.1112.737.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules';
const sharp=require(path.join(lib,'sharp'));
async function main(){
const out=path.join(__dirname,'previews');fs.mkdirSync(out,{recursive:true});
for(const n of [2,3])await sharp(`C:/Users/Jane_/Downloads/日新星空分享卡片 (${n}).svg`).resize({width:810}).png().toFile(path.join(out,`reference-${n}.png`));
if(process.argv.includes('--references'))return;
const {chromium}=require(path.join(lib,'playwright'));
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try {
const page=await browser.newPage({viewport:{width:900,height:1800},deviceScaleFactor:4/3});
await page.route('**/*',r=>r.abort());
let css=fs.readFileSync(path.join(__dirname,'share-card.css'),'utf8');
let js=fs.readFileSync(path.join(__dirname,'share-card.js'),'utf8');
const uri=(p,m)=>'data:'+m+';base64,'+fs.readFileSync(p).toString('base64');
css=css.replaceAll('./assets/gradient.png',uri(path.join(__dirname,'assets/gradient.png'),'image/png')).replaceAll('./assets/SourceHanSerifCN-VF.woff2',uri(path.join(__dirname,'assets/SourceHanSerifCN-VF.woff2'),'font/woff2'));
css+='\n@font-face{font-family:CardFangsong;src:url('+uri('C:/Windows/Fonts/STFANGSO.TTF','font/ttf')+')}';
js=js.replaceAll('./assets/roof.png',uri(path.join(__dirname,'assets/roof.png'),'image/png'));
const samples=fs.readFileSync(path.join(__dirname,'samples.js'),'utf8');
const report=[];
for(const [id,name] of [['032','short'],['115','medium'],['056','long']]){
await page.setContent('<meta charset="utf-8"><style>body{margin:0}'+css+'</style><div id="slot"></div><script>'+samples+'</script><script>'+js+'</script>');
await page.evaluate(id=>document.querySelector('#slot').append(createShareCard(shareCardSamples.find(e=>e.id===id))),id);
await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));await fitShareCard(document.querySelector('.share-card'));});
const metrics=await page.evaluate(()=>{const c=document.querySelector('.share-card'),q=s=>c.querySelector(s),b=s=>q(s).getBoundingClientRect();return {width:c.offsetWidth,height:c.offsetHeight,titleSize:getComputedStyle(q('.share-card__title')).fontSize,titleBottom:b('.share-card__title').bottom,leadTop:b('.share-card__lead').top,bodyFull:q('.share-card__body').textContent===shareCardSamples.find(e=>e.title===q('.share-card__title').textContent).content,footerTextBottom:b('.share-card__resurfaced').bottom,qrTop:b('.share-card__qr').top,labelBottom:b('.share-card__qr-label').bottom,color:getComputedStyle(q('.share-card__qr-label')).color}});
const cdp=await page.context().newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');const {root}=await cdp.send('DOM.getDocument');metrics.fonts={};
for(const selector of ['.share-card__title','.share-card__body','.share-card__intro']){const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector});metrics.fonts[selector]=(await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts.map(f=>({family:f.familyName,postScriptName:f.postScriptName,custom:f.isCustomFont}));}await cdp.detach();
if(metrics.titleBottom>metrics.leadTop-20||metrics.footerTextBottom>metrics.qrTop||metrics.labelBottom>metrics.height||!metrics.bodyFull)throw Error(JSON.stringify(metrics));
const filename=path.join(__dirname,'png-results',`share-card-${name}.png`);fs.mkdirSync(path.dirname(filename),{recursive:true});
if(metrics.height>9000){
  // Capture small document clips to avoid GPU texture wrap on very tall pages.
  const session=await page.context().newCDPSession(page),tiles=[];
  let outputHeight=0;
  for(let y=0;y<metrics.height;y+=1500){
    const height=Math.min(1500,metrics.height-y);
    const shot=await session.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y,width:810,height,scale:4/3}});
    const input=Buffer.from(shot.data,'base64'),tm=await sharp(input).metadata();
    tiles.push({input,left:0,top:outputHeight});outputHeight+=tm.height;
  }
  await sharp({create:{width:1080,height:outputHeight,channels:4,background:'#000000'}}).composite(tiles).png().toFile(filename);await session.detach();
}else await page.locator('.share-card').screenshot({path:filename,timeout:60000});
const meta=await sharp(filename).metadata();report.push({id,...metrics,png:[meta.width,meta.height]});
await sharp(filename).resize({width:540}).toFile(path.join(out,`${name}-review.png`));
}
fs.writeFileSync(path.join(out,'render-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
const longPath=path.join(__dirname,'png-results/share-card-long.png');
const lm=await sharp(longPath).metadata();
const top=await sharp(longPath).extract({left:0,top:0,width:1080,height:1000}).resize(540).toBuffer();
const bottom=await sharp(longPath).extract({left:0,top:lm.height-900,width:1080,height:900}).resize(540).toBuffer();
await sharp({create:{width:1100,height:520,channels:4,background:'#172130'}}).composite([{input:top,left:0,top:0},{input:bottom,left:560,top:0}]).png().toFile(path.join(out,'long-top-bottom.png'));
}finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exit(1)});
