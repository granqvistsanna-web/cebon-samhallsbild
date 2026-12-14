// Batteriberedskap, laddat E i Archivo 800. Kör: node bygg.mjs → svg/, png/, favicon/, kit.html
// Ändra bara här och bygg om, rör aldrig utfilerna för hand.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
const here=import.meta.dirname, L=path.join(os.homedir(),'Documents/Framer/framer-master/.claude/skills/logo/scripts/lib.mjs');
const {fetchFont,outlineText,svgDoc,svgo,png,enlarge,contrast,pngToIco,req}=await import(pathToFileURL(L));
const I='#0F3E51',P='#F5EAE5',O='#FD9215',NAMN='Batteriberedskap';
const file=await fetchFont('Archivo',800,path.join(here,'../fonts'));
for(const d of ['svg','png','favicon']) fs.mkdirSync(path.join(here,d),{recursive:true});
const w=(f,s)=>fs.writeFileSync(path.join(here,f),s);

// ---- ordbilden: BATT + tre staplar + RIBEREDSKAP, med typsnittets egen kerning runt E:et
const paper=req('paper-jsdom'); paper.setup(new paper.Size(9,9));
const ord=(t,x0=0)=>outlineText(file,t,{x0}), hoger=o=>o.bbox[0]+o.bbox[2];
const full=ord('BATTERIBEREDSKAP'), E=new paper.CompoundPath({pathData:ord('E').d,fillRule:'nonzero'}), b=E.bounds;
const inne=(x,y)=>E.contains(new paper.Point(x,y)); let ys=[],pa=false;
for(let y=b.top-2;y<=b.bottom+2;y++){const v=inne(b.x+b.width*.62,y); if(v!==pa){ys.push(y);pa=v}}
const ex=hoger(ord('BATTE'))-b.width;
const staplar=[0,2,4].map(i=>{const m=(ys[i]+ys[i+1])/2;let x=b.right;while(!inne(x,m))x--;return {x:ex,y:ys[i],w:x-b.x,h:ys[i+1]-ys[i]}});
const resten=ord('BATT').d+ord('RIBEREDSKAP',hoger(full)-hoger(ord('RIBEREDSKAP'))).d;
const [X,Y,W,H]=full.bbox, capH=full.capH;
// färger: [text, stapel 1, stapel 2–3]
const logotyp=(t,s1=t,s2=O)=>svgDoc([X,Y,W,H],`<path fill="${t}" d="${resten}"/>`+staplar.map((s,i)=>`<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="${i?s2:s1}"/>`).join(''),NAMN);

// ---- symbolen: E:ets tre staplar, ritade per storlek så kanterna landar på hela pixlar
// [bredd, stapelhöjd, mellanrum, mittstapelns bredd] i pixlar
const PX={16:[10,3,2,8],32:[16,4,4,14],48:[24,6,6,22]};
const sym=(s,{bg=I,fg=P,acc=O,radie=true}={})=>{const k=s>48?s/48:1, [bw,bh,g,mw]=PX[s>48?48:s].map(v=>v*k), hh=bh*3+g*2;
 const x=(s-bw)/2, y=Math.floor((s-hh)/2-s*.02);
 return svgDoc([0,0,s,s],(bg?`<rect width="${s}" height="${s}" rx="${radie?s*.1875:0}" fill="${bg}"/>`:'')+
  [[bw,fg],[mw,acc],[bw,acc]].map(([ww,c],i)=>`<rect x="${x}" y="${y+i*(bh+g)}" width="${ww}" height="${bh}" fill="${c}"/>`).join(''),NAMN)};

// ---- export
const varianter={'farg-pa-ink':[P,P,O],'farg-pa-papper':[I,I,O],'ink':[I,I,I],'papper':[P,P,P],'currentColor':['currentColor','currentColor','currentColor'],'mask-vit':['#FFFFFF','#FFFFFF','#FFFFFF']};
for(const [n,c] of Object.entries(varianter)) w(`svg/logotyp-${n}.svg`,svgo(logotyp(...c)));
w('svg/symbol-pa-ink.svg',svgo(sym(48))); w('svg/symbol-pa-papper.svg',svgo(sym(48,{bg:P,fg:I})));
w('svg/symbol-mask-vit.svg',svgo(sym(48,{bg:null,fg:'#FFFFFF',acc:'#FFFFFF'})));
w('favicon/favicon.svg',svgo(sym(32)));
const ico=[]; for(const s of [16,32,48,180,192,512]){const buf=png(sym(s),s,path.join(here,`favicon/icon-${s}.png`)); if(s<=48) ico.push(buf)}
png(sym(180,{radie:false}),180,path.join(here,'favicon/apple-touch-icon.png'));
w('favicon/favicon.ico',await pngToIco(ico));
png(logotyp(I,I,O),1200,path.join(here,'png/logotyp-farg-pa-papper-1200.png'));
png(logotyp(P,P,O),1200,path.join(here,'png/logotyp-farg-pa-ink-1200.png'));
{const h=60,lw=h*W/H; png(svgDoc([0,0,1200,630],`<rect width="1200" height="630" fill="${I}"/><g transform="translate(${(1200-lw)/2} ${315-h/2}) scale(${h/H}) translate(${-X} ${-Y})">${logotyp(P,P,O).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</g>`,'og'),1200,path.join(here,'png/og-1200x630.png'))}

// ---- kitark
const storlek=(svg,bredd)=>svg.replace('<svg ',`<svg width="${+bredd.toFixed(2)}" height="${+(bredd*H/W).toFixed(2)}" `);
const vidCap=c=>c/capH*W; // logotypens bredd vid en viss versalhöjd
const sz=(svg,s)=>svg.replace('<svg ',`<svg width="${s}" height="${s}" `);
const forst=(s,bg,fg,m)=>{return `<div class="px">${enlarge(sym(s,bg===I?{bg:P,fg:I}:{}),s,m).replace(/^/,`<svg width="${s*m}" height="${s*m}">`)}</svg></div>`};
const falt=(bg,c)=>{const f=bg===I?varianter['farg-pa-ink']:varianter['farg-pa-papper'], ett=bg===I?varianter.papper:varianter.ink;
 return `<div class="falt ${c}"><div class="stor">${storlek(logotyp(...f),420)}</div>
 <div class="nav">${storlek(logotyp(...f),vidCap(14))}<span>Guider</span><span>Om oss</span></div>
 <div class="rad">${[12,10,8].map(c=>`<figure>${storlek(logotyp(...f),vidCap(c))}<figcaption>${c} px versal</figcaption></figure>`).join('')}</div>
 <div class="rad"><figure>${storlek(logotyp(...ett),vidCap(14))}<figcaption>En färg</figcaption></figure></div>
 <div class="rad">${[48,32,16].map(s=>`<figure>${sz(sym(s,bg===I?{bg:P,fg:I}:{}),s)}<figcaption>${s}</figcaption></figure>`).join('')}${forst(16,bg,0,8)}${forst(32,bg,0,4)}</div></div>`};
const cs=capH; // frizon = en versalhöjd
const fri=svgDoc([X-cs,Y-cs,W+2*cs,H+2*cs],`<rect x="${X-cs}" y="${Y-cs}" width="${W+2*cs}" height="${H+2*cs}" fill="#FD921526"/>`+logotyp(I,I,O).replace(/^<svg[^>]*>|<\/svg>$/g,''),'frizon');
w('kit.html',`<!DOCTYPE html>
<html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Batteriberedskap – logotyp</title>
<link rel="icon" href="favicon/favicon.svg"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600&display=swap">
<style>
*{box-sizing:border-box;margin:0}body{background:#fff;color:${I};font:400 15px/1.5 Poppins,sans-serif;padding:48px 24px 80px}main{max-width:1240px;margin:auto}
h1,h2{font-weight:600;letter-spacing:-.01em;line-height:1.25}h1{font-size:22px}h1+p{margin-top:8px;max-width:46em}h2{font-size:17px;margin:40px 0 12px}
.par{display:grid;grid-template-columns:1fr 1fr;gap:16px}.falt{border-radius:6px;min-width:0;overflow:hidden}.ink{background:${I};color:${P};--l:#F5EAE52E}.papper{background:${P};--l:#0F3E5126}
.stor{height:200px;display:grid;place-items:center}.stor svg{max-width:86%;height:auto}.nav{height:64px;padding:0 20px;display:flex;align-items:center;gap:24px;border-top:1px solid var(--l)}.nav svg{margin-right:auto}
.rad{padding:20px;display:flex;flex-wrap:wrap;align-items:center;gap:24px 32px;border-top:1px solid var(--l)}figure{display:flex;flex-direction:column;gap:8px;font-size:12px}svg{display:block;flex:none}
.fri{background:${P};border-radius:6px;padding:40px;display:grid;place-items:center}.fri svg{width:min(640px,100%);height:auto}.og{width:100%;max-width:600px;border-radius:6px;display:block}
@media(max-width:800px){.par{grid-template-columns:minmax(0,1fr)}.nav span{display:none}}
</style></head><body><main><h1>Batteriberedskap, laddat E</h1>
<p>Archivo ExtraBold i versaler. Det första E:et är tre laddningsstaplar: den översta i textens färg, de två nedre orange. I en färg blir alla staplar samma färg och E:et läses ändå.</p>
<h2>Logotyp och symbol</h2><div class="par">${falt(I,'ink')}${falt(P,'papper')}</div>
<h2>Frizon, en versalhöjd runt om</h2><div class="fri">${fri.replace('<svg ','<svg width="640" ')}</div>
<h2>Delningsbild</h2><img class="og" src="png/og-1200x630.png" alt="Batteriberedskap på mörkblått">
</main></body></html>`);
console.log(JSON.stringify({staplar:staplar.map(s=>[s.y,s.h,s.w]),navBredd:Math.round(vidCap(14)),kontrast:{inkPapper:contrast(I,P),orangeInk:contrast(O,I),orangePapper:contrast(O,P)},
 utanText:fs.readdirSync(path.join(here,'svg')).every(f=>!/<text|stroke=/.test(fs.readFileSync(path.join(here,'svg',f),'utf8'))),
 maskVit:['logotyp','symbol'].every(n=>!/fill="#(?!fff\b|FFFFFF\b)/i.test(fs.readFileSync(path.join(here,`svg/${n}-mask-vit.svg`),'utf8')))}));
