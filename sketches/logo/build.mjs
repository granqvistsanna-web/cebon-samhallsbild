// Bygger svg/ och index.html. Kör: node build.mjs (kräver logo-skillens setup.sh)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
const here=import.meta.dirname, S=path.join(os.homedir(),'Documents/Framer/framer-master/.claude/skills/logo/scripts/lib.mjs');
const {fetchFont,outlineText,svgDoc,svgo,req}=await import(pathToFileURL(S));
const I='#0F3E51',P='#F5EAE5',O='#FD9215';
const fd=path.join(here,'fonts'), pop=await fetchFont('Poppins',600,fd), bar=await fetchFont('Barlow Semi Condensed',800,fd);
const R=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const cell=(y,w,h,c)=>{const r=h/2;return `<path fill="${c}" d="M0 ${y}H${w-r}a${r} ${r} 0 0 1 0 ${h}H0Z"/>`};

// Symboler: en ritning per storlek så att kanterna landar på hela pixlar. f = text, g = fält
const A={16:f=>[12,14,cell(0,10,6,f)+cell(7,12,7,O)], 24:f=>[18,22,cell(0,15,9,f)+cell(11,18,11,O)], 32:f=>[24,28,cell(0,20,12,f)+cell(14,24,14,O)]};
const B={
 16:(f,g)=>[12,16,R(0,3,12,13,f,1)+R(3,0,6,4,f,1)+R(2,5,3,3,g)+R(7,5,3,3,g)+R(2,10,3,3,g)+R(7,10,3,3,O)],
 24:(f,g)=>[18,24,R(0,4,18,20,f,1.5)+R(5,0,8,6,f,1.5)+R(4,8,4,4,g)+R(10,8,4,4,g)+R(4,15,4,4,g)+R(10,15,4,4,O)],
 32:(f,g)=>[24,32,R(0,6,24,26,f,2)+R(6,0,12,8,f,2)+R(4,10,6,6,g)+R(14,10,6,6,g)+R(4,20,6,6,g)+R(14,20,6,6,O)]};
const C={16:f=>[10,16,R(0,0,10,4,f)+R(0,6,8,4,O)+R(0,12,10,4,O)], 24:f=>[14,20,R(0,0,14,4,f)+R(0,8,12,4,O)+R(0,16,14,4,O)], 32:f=>[18,26,R(0,0,18,6,f)+R(0,10,16,6,O)+R(0,20,18,6,O)]};
const symbol=(M,s,f,g)=>{const [w,h,x]=M[s](f,g);return svgDoc([-(s-w)/2,-(s-h)/2,s,s],x,'Batteriberedskap')};

// Ordbilder
const pw=outlineText(pop,'Batteriberedskap',{trackEm:-.02}), bw=outlineText(bar,'BATTERIBEREDSKAP',{trackEm:.01});
const paper=req('paper-jsdom'); paper.setup(new paper.Size(9,9));
const kids=new paper.CompoundPath(bw.d).children, e=kids.find(c=>Math.abs(c.bounds.width-441)<1&&c.bounds.height==700);
const rest=kids.filter(c=>c!==e).map(c=>c.pathData).join(''), ex=e.bounds.x;
const lockAB=M=>(f,g)=>{ // 1 enhet = 1 px i navstorlek: symbol 24, ordbild 19 px
 const [w,h,x]=M[24](f,g), k=19/1000, gap=10, cap=pw.capH*k, base=12+cap/2, W=w+gap+pw.bbox[2]*k;
 return [svgDoc([0,0,W,24],`<g transform="translate(0 ${(24-h)/2})">${x}</g><path fill="${f}" transform="translate(${w+gap-pw.bbox[0]*k} ${base}) scale(${k})" d="${pw.d}"/>`,'Batteriberedskap'),W,24]};
const lockC=f=>{const k=.02,W=bw.bbox[2]*k;
 return [svgDoc([bw.bbox[0],bw.bbox[1],bw.bbox[2],bw.bbox[3]],`<path fill="${f}" d="${rest}"/>`+R(ex,-700,441,152,f)+R(ex,-426,400,152,O)+R(ex,-152,441,152,O),'Batteriberedskap'),W,bw.bbox[3]*k]};
// Dagens, uppmätt ur .logo i webb/index.html
const nuMark=(f,g)=>R(0,0,26,15,f,4)+R(2,2,22,11,g,2)+R(3.5,3.5,19*.68,8,O)+`<path fill="${f}" d="M27 2h.5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H27z"/>`;
const nu={lock:(f,g)=>{const k=.019,x=39,W=x+pw.bbox[2]*k;return [svgDoc([0,0,W,24],`<g transform="translate(0 4.5)">${nuMark(f,g)}</g><path fill="${f}" transform="translate(${x-pw.bbox[0]*k} ${12+pw.capH*k/2}) scale(${k})" d="${pw.d}"/>`,'Batteriberedskap'),W,24]},
 sym:(s,f,g)=>svgDoc([0,-7.25,29.5,29.5],nuMark(f,g),'Batteriberedskap')};

const dirs=[
 {id:'a-battericeller',t:'A. Två celler',k:'Säker',lock:lockAB(A),sym:(s,f,g)=>symbol(A,s,f,g),txt:'Ett B byggt av två battericeller på varandra, som modulerna i ett hemmabatteri. Den nedre är laddad. Enklast av de tre och håller i alla storlekar.',obs:'B-monogram är vanliga, så den sticker ut minst.'},
 {id:'b-huset',t:'B. Huset',k:'Idé',lock:lockAB(B),sym:(s,f,g)=>symbol(B,s,f,g),txt:'Batteriet är ett hus. Polen blir skorsten och ett fönster lyser när resten är släckt. Samma bild som staden på sajten, i en symbol.',obs:'Läses först som hus, sedan som batteri. Starkast på mörkt: på papper ser även de släckta fönstren ljusa ut.'},
 {id:'c-laddat-e',t:'C. Laddat E',k:'Typografi',lock:lockC,sym:(s,f,g)=>symbol(C,s,f,g),txt:'Ordet bär allt, i samma versaler som rubrikerna. Det första E:et är tre laddningsstaplar, två av dem fyllda. Ingen symbol bredvid namnet.',obs:'Ensam kan ikonen läsas som en menyikon. Ritas om i Uni Sans om den väljs.'},
];
fs.mkdirSync(path.join(here,'svg'),{recursive:true});
for(const d of dirs) for(const [n,f,g] of [['pa-papper',I,P],['pa-ink',P,I]]){
 fs.writeFileSync(path.join(here,`svg/${d.id}-logotyp-${n}.svg`),svgo(d.lock(f,g)[0]));
 for(const s of [16,32]) fs.writeFileSync(path.join(here,`svg/${d.id}-symbol-${s}-${n}.svg`),svgo(d.sym(s,f,g)));}

const size=(svg,w,h)=>svg.replace('<svg ',`<svg width="${+w.toFixed(2)}" height="${+h.toFixed(2)}" `);
const nav=(d,f,g)=>`<div class="nav">${size(...d.lock(f,g))}<span>Guider</span><span>Om oss</span></div>`;
const falt=(d,f,g,c)=>{const [s,w,h]=d.lock(f,g),k=300/w;return `<div class="falt ${c}"><div class="stor">${size(s,300,h*k)}</div>${nav(d,f,g)}<div class="sma"><figure>${size(d.sym(32,f,g),32,32)}<figcaption>32</figcaption></figure><figure>${size(d.sym(16,f,g),16,16)}<figcaption>16</figcaption></figure></div></div>`};
const sek=d=>`<section id="${d.id}"><header><h2>${d.t}</h2><p class="k">${d.k}</p><p>${d.txt}</p><p class="obs">${d.obs}</p></header><div class="par">${falt(d,P,I,'ink')}${falt(d,I,P,'papper')}</div></section>`;
const idag={id:'idag',t:'Dagens',k:'Jämförelse',lock:nu.lock,sym:nu.sym,txt:'Batteriet med kontur som ligger på sajten nu.',obs:'Konturen blir tunn i 16 px och symbolen liknar telefonens batteriikon.'};
const rad=(f,g,c)=>`<div class="falt ${c}">${[idag,...dirs].map(d=>nav(d,f,g)).join('')}</div>`;
fs.writeFileSync(path.join(here,'index.html'),`<!DOCTYPE html>
<html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Batteriberedskap – logotypskisser</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600&display=swap">
<style>
*{box-sizing:border-box;margin:0}body{background:#fff;color:${I};font:400 15px/1.55 Poppins,sans-serif;padding:48px 24px 80px}
main{max-width:1240px;margin:auto}h1,h2{font-size:22px;line-height:1.25;font-weight:600;letter-spacing:-.01em}h1+p{max-width:44em;margin-top:8px}
section{margin-top:56px}section>header{display:grid;grid-template-columns:1fr 2fr 1.4fr;gap:4px 32px;margin-bottom:20px}.k{display:none}.obs{color:#4A6976}
.par{display:grid;grid-template-columns:1fr 1fr;gap:16px}.falt{border-radius:6px;overflow:hidden;min-width:0}.ink{background:${I};color:${P};--l:#F5EAE52E}.papper{background:${P};color:${I};--l:#0F3E5126}
.stor{height:200px;display:grid;place-items:center}.nav{height:64px;padding:0 20px;display:flex;align-items:center;gap:24px;font-size:15px;border-top:1px solid var(--l)}.nav:first-child{border-top:0}.nav svg{margin-right:auto;flex:none}
.sma{height:88px;padding:0 20px;display:flex;align-items:center;gap:28px;border-top:1px solid var(--l)}figure{display:flex;align-items:center;gap:10px;font-size:12px}svg{display:block}
@media(max-width:800px){.par,section>header{grid-template-columns:minmax(0,1fr)}.nav span{display:none}}
</style></head><body><main>
<h1>Tre riktningar för logotypen</h1><p>I varje fält: stor, i ett 64 px högt nav i verklig storlek, och symbolen ensam i 32 och 16 px.</p>
<section><header><h2>Sida vid sida i navet</h2><p>Uppifrån: dagens, A, B, C</p></header><div class="par">${rad(P,I,'ink')}${rad(I,P,'papper')}</div></section>
${dirs.map(sek).join('\n')}
${sek(idag)}
</main></body></html>`);
