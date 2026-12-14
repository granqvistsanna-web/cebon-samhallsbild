// Batterisymbol + ordbild i Uni Sans Heavy (Cebons rubriktypsnitt, bara versaler), med grotesker som jämförelse. Kör: node bygg.mjs → svg/ och jamforelse.png
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
const here=import.meta.dirname, L=path.join(os.homedir(),'Documents/Framer/framer-master/.claude/skills/logo/scripts/lib.mjs');
const {fetchFont,outlineText,svgDoc,svgo,png}=await import(pathToFileURL(L));
const I='#0F3E51',P='#F5EAE5',O='#FD9215',NAMN='Batteriberedskap';
for(const d of ['svg','png']) fs.mkdirSync(path.join(here,d),{recursive:true});
const R=(x,y,w,h,r=0)=>`M${x+r} ${y}h${w-2*r}a${r} ${r} 0 0 1 ${r} ${r}v${h-2*r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w-2*r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h-2*r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const p=(d,c)=>`<path fill="${c}" fill-rule="evenodd" d="${d}"/>`;
const pol=(x,y,w,h,r)=>`M${x} ${y}h${w-r}a${r} ${r} 0 0 1 ${r} ${r}v${h-2*r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w-r)}z`;
// Varje symbol: [bredd, höjd, (text)=>svg]. Enheter = px i 16-raden, så alla kanter ligger på hela pixlar.
const M={
 kontur:[16,10,f=>p(R(0,0,14,10,2)+R(2,2,10,6,.5),f)+p(R(3,3,5,4),O)+p(pol(14.75,3,1.25,4,.6),f)],
 fylld:[16,10,f=>p(R(0,0,14,10,2)+R(2,2,6,6,.5),f)+p(R(2,2,6,6,.5),O)+p(pol(14.75,3,1.25,4,.6),f)],
 celler:[16,10,f=>p('M2 0H4V10H2A2 2 0 0 1 0 8V2A2 2 0 0 1 2 0z'+R(5,0,4,10),O)+p('M10 0H12A2 2 0 0 1 14 2V8A2 2 0 0 1 12 10H10z',f)+p(pol(14.75,3,1.25,4,.6),f)],
};
const UNI=path.join(os.homedir(),'Library/Fonts/uni-sans-heavy.otf'); // licensierat typsnitt, ligger inte i repot
const fonts=[['Uni Sans',900,.01],['Familjen Grotesk',700,-.015],['Hanken Grotesk',700,-.03],['Archivo',700,-.02]];
const W={}; for(const [fam,wt,tr] of fonts) W[fam]=outlineText(fam==='Uni Sans'?UNI:await fetchFont(fam,wt,path.join(here,'../fonts')),NAMN,{trackEm:tr});
// Lås: versalhöjd 10, symbol 1,3 × versalhöjden, centrerad på versalerna
const lock=(m,fam,f,bg)=>{const [w,h,d]=M[m],t=W[fam],k=10/t.capH,s=13/h,x=w*s+5,tw=t.bbox[2]*k,H=fam==='Uni Sans'?15:18; // versaler har inga nedstaplar
 return [x+tw,H,`<g transform="translate(0 ${(15-13)/2}) scale(${s})">${d(f)}</g><path fill="${f}" transform="translate(${x-t.bbox[0]*k} 12.5) scale(${k})" d="${t.d}"/>`]};
const doc=(m,fam,f)=>{const [w,h,x]=lock(m,fam,f);return svgDoc([0,0,+w.toFixed(3),h],x,NAMN)};
const sym=(m,f)=>svgDoc([0,0,M[m][0],M[m][1]],M[m][2](f),NAMN);
const ikon=(m,s=32)=>svgDoc([0,0,s,s],`<rect width="${s}" height="${s}" rx="${s*.1875}" fill="${I}"/><g transform="translate(${s*.1875-(0)} ${s*.5-5*s/25.6}) scale(${s/25.6})">${M[m][2](P)}</g>`,NAMN);
const slug=s=>s.toLowerCase().replace(/ /g,'-');
for(const m in M){for(const [n,f] of [['pa-ink',P],['pa-papper',I]]){fs.writeFileSync(path.join(here,`svg/symbol-${m}-${n}.svg`),svgo(sym(m,f)));for(const [fam] of fonts) fs.writeFileSync(path.join(here,`svg/logotyp-${m}-${slug(fam)}-${n}.svg`),svgo(doc(m,fam,f)))}
 fs.writeFileSync(path.join(here,`svg/ikon-${m}.svg`),svgo(ikon(m)))}
// Jämförelse: rader = symbol, kolumner = typsnitt, plus 32/16 px
let s='',y=0; for(const bg of [I,P]) for(const m in M){const f=bg===I?P:I; s+=`<rect x="0" y="${y}" width="2290" height="150" fill="${bg}"/>`;
 fonts.forEach(([fam],i)=>{const [w,h,x]=lock(m,fam,f),k=2.9;s+=`<g transform="translate(${50+i*490} ${y+48}) scale(${k})">${x}</g>`});
 s+=`<g transform="translate(2030 ${y+55}) scale(2)">${M[m][2](f)}</g><g transform="translate(2130 ${y+60})">${M[m][2](f)}</g><g transform="translate(2190 ${y+50})">${ikon(m,32).replace(/<title>.*?<\/title>/,'').replace('<svg ','<svg width="32" height="32" ')}</g>`; y+=150}
png(svgDoc([0,0,2290,y],s,'jamforelse'),2290,path.join(here,'jamforelse.png'));
