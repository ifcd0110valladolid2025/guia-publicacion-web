const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const root=process.argv[2]||'http://guia-publicacion-web/';
const folder=process.env.AULA_QA_DIR||require('node:path').resolve(__dirname,'../test-results/lectura');fs.mkdirSync(folder,{recursive:true});
const tabs=['inicio','wamp','ftp','sitemap','robots','meta','search-console','google-analytics','comandos','actividades','tablon','glosario'];
async function auditContrast(page){return page.evaluate(()=>{
 const rgb=s=>{const n=s.match(/[\d.]+/g)?.map(Number)||[0,0,0];return [n[0],n[1],n[2],n.length>3?n[3]:1]};
 const over=(top,bottom)=>{const a=top[3]+bottom[3]*(1-top[3]);return [...top.slice(0,3).map((v,i)=>(v*top[3]+bottom[i]*bottom[3]*(1-top[3]))/a),a]};
 const bg=el=>{let chain=[];for(let p=el;p;p=p.parentElement)chain.unshift(p);return chain.reduce((c,p)=>over(rgb(getComputedStyle(p).backgroundColor),c),[255,255,255,1])};
 const lum=c=>c.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
 const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
 let failures=[],checked=0,min=100;
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const n=walker.currentNode,el=n.parentElement;
  if(!n.textContent.trim()||!el||['SCRIPT','STYLE','OPTION'].includes(el.tagName)||!el.getClientRects().length||el.closest('[hidden]'))continue;
  const s=getComputedStyle(el);if(s.visibility==='hidden'||Number(s.opacity)===0)continue;
  let hidden=false;for(let p=el;p;p=p.parentElement)if(Number(getComputedStyle(p).opacity)===0)hidden=true;
  if(hidden)continue;
  const background=bg(el);const r=ratio(over(rgb(s.color),background),background);checked++;min=Math.min(min,r);
  if(r<4.5)failures.push({text:n.textContent.trim().slice(0,85),ratio:Math.round(r*100)/100,color:s.color,bg:background,tag:el.tagName,cls:el.className});
 }
 for(const el of document.querySelectorAll('input[placeholder],textarea[placeholder]')){
  if(!el.getClientRects().length||el.closest('[hidden]'))continue;
  const background=bg(el);const r=ratio(over(rgb(getComputedStyle(el,'::placeholder').color),background),background);checked++;min=Math.min(min,r);
  if(r<4.5)failures.push({text:'placeholder '+el.id,ratio:r});
 }
 for(const el of document.querySelectorAll('input:not([type=checkbox]),select,textarea')){
  if(!el.getClientRects().length||el.closest('[hidden]'))continue;
  const background=bg(el);const r=ratio(over(rgb(getComputedStyle(el).color),background),background);checked++;min=Math.min(min,r);
  if(r<4.5)failures.push({text:'campo '+el.id,ratio:r});
 }
 return {checked,min,failures};
});}
(async () => {
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const report=[];
 try {
  for (const scheme of ['light','dark']) {
   const page=await browser.newPage({viewport:{width:1440,height:950},colorScheme:scheme});
   await page.route('**/*',route=> new URL(route.request().url()).origin===new URL(root).origin ? route.continue() : route.abort());
   for (const id of [...tabs,'privacidad','taller','horario','servicios','ficha']) {
    const path={inicio:'',privacidad:'public/politica-privacidad.html',taller:'ejemplo/index.html',horario:'ejemplo/horario.html',servicios:'ejemplo/servicios.html',ficha:'ejemplo/ficha.html?servicio=ajuste-frenos'}[id] ?? id+'.html';
    const response=await page.goto(new URL(path,root).href);
    assert.equal(response.status(),200,path);
    assert.equal(await page.locator('main h1').count(),1,path);
    assert.equal(await page.locator('[role=tabpanel]').count(),0,path);
    if (scheme==='light' && ['inicio','tablon','robots'].includes(id)) await page.screenshot({path:folder+'/'+id+'.png'});
    await page.locator('details').evaluateAll(nodes=>nodes.forEach(node=>node.open=true));
    if(id==='sitemap'||id==='robots'){
     await page.locator(id==='sitemap'?'[data-action=cargarEjemplosMapaSitio]':'[data-template=admin]').click();
     await page.locator(id==='sitemap'?'[data-action=generarMapaSitio]':'[data-action=generarRobots]').click();
    }
    if(id==='meta'){
      await page.fill('#metaTitle','Taller de ejemplo');
      await page.locator('#generar-etiquetas').click();
    }
    if(id==='privacidad') await page.evaluate(()=>document.getElementById('cookie-banner').hidden=false);
    const result=await auditContrast(page);
    report.push({scheme,id,...result});
    for(const width of [320,390]){
     await page.setViewportSize({width,height:844});
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Desbordamiento a '+width+' px: '+id);
    }
    if(scheme==='light' && id==='inicio') await page.screenshot({path:folder+'/movil-inicio.png',fullPage:true});
    await page.setViewportSize({width:1440,height:950});
   }
   await page.close();
  }
  const failures=report.flatMap(r=>r.failures.map(f=>({page:r.id,...f})));
  fs.writeFileSync(folder+'/contraste.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify({states:report.length,checks:report.reduce((n,r)=>n+r.checked,0),min:Math.min(...report.map(r=>r.min)),failures:failures.slice(0,15)}));
  assert.equal(failures.length,0);
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
