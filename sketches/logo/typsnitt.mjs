// Laddat E i flera typsnitt. Kör: node typsnitt.mjs → typsnitt.html
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
const here=import.meta.dirname, S=path.join(os.homedir(),'Documents/Framer/framer-master/.claude/skills/logo/scripts/lib.mjs');
const {fetchFont,outlineText,svgDoc,req}=await import(pathToFileURL(S));
const I='#0F3E51',P='#F5EAE5',O='#FD9215', paper=req('paper-jsdom'); paper.setup(new paper.Size(9,9));
// [typsnitt, vikt, spärrning, hörnradie som andel av stapelns höjd, kommentar]
const F=[
 ['Barlow Semi Condensed',800,.01,0,'Som i första skissen, nära rubrikerna'],
 ['Big Shoulders Display',800,.02,0,'Smalast och högst, affischkänsla'],
 ['Saira Semi Condensed',700,.01,0,'Fyrkantig och teknisk'],
 ['League Spartan',800,0,0,'Geometrisk och kompakt'],
 ['Poppins',700,.01,0,'Samma familj som brödtexten'],
 ['Outfit',700,.02,0,'Geometrisk, mjukare och lättare'],
 ['Familjen Grotesk',700,.01,0,'Svenskritad, lite egen i formerna'],
 ['Archivo',800,0,0,'Rak och saklig grotesk'],
 ['Nunito',900,.01,.5,'Rundade ändar, vänligast'],
 ['Unbounded',700,-.02,0,'Bred och rund, tar mest plats'],
];
const opt=[];
for(const [fam,wt,tr,rr,txt] of F){
 const file=await fetchFont(fam,wt,path.join(here,'fonts')), T='BATTERIBEREDSKAP', full=outlineText(file,T,{trackEm:tr}), upm=full.upm;
  // E:ets staplar mäts i typsnittets eget E: höjd, plats och längd
 const solo=new paper.CompoundPath({pathData:outlineText(file,'E').d,fillRule:'nonzero'}), b=solo.bounds, inside=(x,y)=>solo.contains(new paper.Point(x,y));
 const px=b.x+b.width*.62, ys=[]; let on=false;
 for(let y=b.top-2;y<=b.bottom+2;y++){const v=inside(px,y); if(v!==on){ys.push(y);on=v}}
 if(ys.length!==6) throw new Error(fam+' E: '+ys);
 const bars=[0,2,4].map(i=>{const m=(ys[i]+ys[i+1])/2; let x=b.right; while(!inside(x,m))x--; return [ys[i],ys[i+1]-ys[i],x-b.x]});
 // Ordet i tre delar: BATT + staplar + resten, lagda där typsnittets egen kerning vill ha dem
 const del=(t,x=0)=>outlineText(file,t,{trackEm:tr,x0:x}), hoger=o=>o.bbox[0]+o.bbox[2];
 const fore=del('BATT'), ex=hoger(del('BATTE'))-b.width, slut='RIBEREDSKAP', efter=del(slut,hoger(full)-hoger(del(slut)));
 const rest=fore.d+efter.d, [x0,y0,w,h]=full.bbox;
 const svg=f=>svgDoc([x0,y0,w,h],`<path fill="${f}" d="${rest}"/>`+bars.map(([y,hh,l],i)=>`<rect x="${ex}" y="${y}" width="${l}" height="${hh}" rx="${hh*rr}" fill="${i?O:f}"/>`).join(''),'Batteriberedskap');
 opt.push({fam,wt,txt,svg,ratio:w/h,capR:full.capH/h});
 console.log(fam,bars.map(a=>a.map(Math.round).join('/')).join(' '),'navbredd',Math.round(14/full.capH*w));
}
const sz=(o,f,W)=>o.svg(f).replace('<svg ',`<svg width="${W.toFixed(1)}" height="${(W/o.ratio).toFixed(1)}" `);
const navW=o=>14/o.capR*o.ratio; // versalhöjd 14 px i navet
const falt=(o,f,c)=>`<div class="falt ${c}"><div class="stor">${sz(o,f,340)}</div><div class="nav">${sz(o,f,navW(o))}<span>Guider</span><span>Om oss</span></div></div>`;
fs.writeFileSync(path.join(here,'typsnitt.html'),`<!DOCTYPE html>
<html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Batteriberedskap – laddat E i tio typsnitt</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600&display=swap">
<style>
*{box-sizing:border-box;margin:0}body{background:#fff;color:${I};font:400 15px/1.5 Poppins,sans-serif;padding:48px 24px 80px}main{max-width:1240px;margin:auto}
h1,h2{font-weight:600;letter-spacing:-.01em;line-height:1.25}h1{font-size:22px}h1+p{margin-top:8px}h2{font-size:17px}
section{margin-top:40px}header{display:flex;flex-wrap:wrap;gap:2px 16px;align-items:baseline;margin-bottom:12px}header p{color:#4A6976}
.par{display:grid;grid-template-columns:1fr 1fr;gap:16px}.falt{border-radius:6px;min-width:0}.ink{background:${I};color:${P};--l:#F5EAE52E}.papper{background:${P};--l:#0F3E5126}
.stor{height:130px;display:grid;place-items:center}.stor svg{max-width:88%;height:auto}.nav{height:64px;padding:0 20px;display:flex;align-items:center;gap:24px;border-top:1px solid var(--l)}.nav svg{margin-right:auto;flex:none}svg{display:block}
@media(max-width:800px){.par{grid-template-columns:minmax(0,1fr)}.nav span{display:none}}
</style></head><body><main><h1>Laddat E i tio typsnitt</h1><p>Stor och i ett 64 px högt nav. Alla har samma versalhöjd i navet, 14 px.</p>
${opt.map((o,i)=>`<section><header><h2>${i+1}. ${o.fam}</h2><p>${o.txt}</p></header><div class="par">${falt(o,P,'ink')}${falt(o,I,'papper')}</div></section>`).join('\n')}
</main></body></html>`);
