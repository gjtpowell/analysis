import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const {total,unchecked,flagged,flags:data}=JSON.parse(fs.readFileSync('src/snapshot.json','utf8'))
const fmt=n=>n.toLocaleString('en-US')
if(total!==unchecked+flagged || flagged<=0 || data.length!==4 || data.some(row=>row[1]>flagged || row[1]<0)) throw Error('Check the snapshot counts and the four flag rows')
const scale=Math.max(300, ...data.map(row=>row[1]))

let seed=55
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const path=(d,stroke,w,fill='none',a=1)=>`<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${fill}" opacity="${a}"/>`
const rect=(x,y,w,h,c,rx=0,a=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}" opacity="${a}"/>`
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
let sky=`<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#123558"/><stop offset=".62" stop-color="#277e98"/><stop offset="1" stop-color="#f4c183"/></linearGradient>
<linearGradient id="blend"><stop offset=".38" stop-color="#09243f"/><stop offset="1" stop-color="#09243f" stop-opacity="0"/></linearGradient>
<linearGradient id="water" x2="0" y2="1"><stop stop-color="#287994"/><stop offset="1" stop-color="#10395b"/></linearGradient>
<clipPath id="frame"><rect width="1440" height="306"/></clipPath>
</defs><g clip-path="url(#frame)">`+rect(0,0,1440,306,'#09243f')+rect(550,0,900,234,'url(#sky)')+circle(1248,145,68,'#ffcc7a')
sky+=repeat(26,()=>rect(830+rand()*625,rand()*162,rand()*150+20,rand()*2.4+.5,'#baf6eb',1,.05+rand()*.13))
sky+=path('M660 214 L810 168 895 201 990 179 1070 199 1160 179 1200 187 1310 166 1360 174 1440 143V240H660Z','none',0,'#467e91')
for(let i=0;i<2;i++){
let x=710
while(x<1450){
const w=rand()*23+7,h=rand()*(x>1180 && x<1330?15:53)+9+(i?0:12),c=i?'#16516e':'#326d84'
sky+=rect(x,233-h,w,h,c)
if(rand()>.7)sky+=rect(x+3,227-h,w/2,9,c)
for(let a=3;a<w-3;a+=5)for(let b=5;b<h-4;b+=6)if(rand()<.3)sky+=rect(x+a,233-h+b,2,2,'#ffdd92',0,.45)
x+=w+rand()*3}}
sky+=rect(550,231,900,76,'url(#water)')+repeat(170,()=>rect(760+rand()*690,232+rand()*74,rand()*62+4,rand()*2+.3,'#75d2da',1,rand()*.42))
sky+=repeat(50,()=>rect(1248+(rand()-.5)*133-26,232+rand()*73,rand()*55+9,rand()*2+.6,'#ffcc7a',1,rand()*.85))
let deck=x=>210-.000047*(x-1140)**2
for(let x=785;x<1510;x+=91){let y=deck(x);sky+=path(`M${x-9} ${y}l6 16v22h7v-22l6-16Z`,'none',0,'#102e4b')}
for(let [x,y,end,ey] of [[710,131,942,105],[942,105,1360,31],[1360,31,1560,130]]){
const cable=t=>(1-t)**2*y+2*t*(1-t)*(end-x>300?269:230)+t*t*ey
let d=''
for(let i=0;i<=100;i++){let t=i/100,xx=x+(end-x)*t,yy=cable(t);d+=(i?'L':'M')+xx+' '+yy;if(i%(end-x>300?3:5)==0)sky+=path(`M${xx} ${yy}V${deck(xx)}`,'#9fddd8',1.25,'none',.9)}
sky+=path(d,'#102e4b',4.3)+path(d,'#92deda',1.7)
}
for(let [x,y,s] of [[942,101,.64],[1360,25,1]]){
sky+=`<g transform="translate(${x} ${y}) scale(${s})">`
for(let k of [-17,9]) sky+=path(`M${k} 0h9l3 214h-16Z`,'none',0,'#0b2845')+rect(k,0,2,191,'#60bfca')+rect(k+2,-2,4,3,'#ffb357')
for(let k of [12,43,74,105,136,180])sky+=rect(-13,k,29,7,'#0b2845')+rect(-13,k,29,1,'#60bfca')
sky+=rect(-27,210,54,11,'#09243f')+'</g>'}
let road='';for(let x=700;x<=1450;x+=5)road+=(x==700?'M':'L')+x+' '+deck(x)
sky+=path(road,'#0b2948',11)+path(road,'#ffce84',2)+`<g transform="translate(0 -5)">${path(road,'#8bcad3',1.4)}</g>`
for(let x=795;x<1460;x+=36)sky+=path(`M${x} ${deck(x)-5}v-9h3`,'#0b2948',1.6)+circle(x+3,deck(x)-14,1.7,'#ffde99')
sky+=rect(548,0,505,306,'url(#blend)')+'</g>'
fs.writeFileSync('site/bridge.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 306">'+sky+'</svg>')
const navy='#09243f',muted='#4a6477',teal='#00796e',white='#ffffff'
const t=(x,y,txt,size,c=navy,b=0,space=0,anchor='start')=>`<text x="${x}" y="${y}" fill="${c}" font-family="DM Sans,sans-serif" font-size="${size}" font-weight="${b?700:400}" letter-spacing="${space}" text-anchor="${anchor}">${txt}</text>`
let head=rect(0,0,1440,810,'#fff')+sky
head+=path('M56 57L67 29H74L64 57ZM80 57L78 29H85L90 57Z','none',0,'#52e3ca')+path('M72 57L75 29','#ffffff',2).replace('<path','<path stroke-dasharray="6 4"')
head+=t(102,51,'DataWorksWithAI',23,white,1,-.65)+path('M315 32V56','#537285',1)+t(336,50,'U.S. TOLL PROCUREMENT',16,'#a0d8e4',1,1.8)
head+=t(54,144,'Historical pricing review',64,white,1,-2.5)
;[[fmt(total),'Pricing records',white],[fmt(unchecked),'Unchecked','#bce9f4'],[fmt(flagged),'Flagged for review','#ffcd79']].forEach(([n,label,c],i)=>{let x=58+223*i;head+=t(x,231,n,45,c,1,-1.4)+t(x,266,label,21,'#e3eef5');if(i)head+=path('M'+(x-42)+' 194v76','#335370',1.5)})
let foot=path('M56 738H1384','#d8e3e7',1.5)+t(56,780,'Historical snapshot   /   A record can have multiple flags. Each flag needs verification.',17,muted)+t(1384,780,'dataworkswithai.com',18,navy,1,0,'end')
let panels=[]
for(let i=0;i<data.length;i++){
let g=t(56,377,'Selected pricing flags',33,navy,1,-1)+t(826,375,'RECORDS',15,muted,1,1.6,'end')
data.forEach(([label,num],k)=>{
let y=411+k*74,sel=i===k
g+=rect(55,y,795,63,sel?'#e3f6f3':'#ffffff',10)
g+=t(75,y+39,label,20,sel?teal:navy,sel?1:0,-.3)
g+=rect(419,y+24,307,15,'#e7eef1',4)+rect(419,y+24,307*num/scale,15,sel?'#009987':'#4485a7',Math.min(4,num/2))
g+=t(826,y+40,num,24,sel?teal:navy,1,-.4,'end')
})
let [label,n,action,body]=data[i],pct=(n/flagged*100).toFixed(1)
g+=rect(894,344,490,355,'#f0f6f8',18)+t(924,389,'REVIEW PRIORITY',16,teal,1,1.5)
g+=t(924,462,pct+'%',58,navy,1,-2.6)+t(924,495,n+' of '+fmt(flagged)+' flagged records',20,muted)
let ring='cx="1299" cy="433" r="45" stroke-width="12" fill="none"'
g+='<circle '+ring+' stroke="#d5e6eb"/><circle '+ring+' transform="rotate(-90 1299 433)" stroke="#009987" stroke-dasharray="'+(n/flagged*282.743)+' 283"/>'
g+=path('M924 523H1354','#cfdee4',1.5)+t(924,568,action,27,navy,1,-.6)+body.map((s,j)=>t(924,606+j*29,s,19,'#314f64',0,-.15)).join('')
panels.push(g)
}
const svg=(i)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 810" width="1440" height="810">${head}${panels[i]}${foot}</svg>`
let template=fs.readFileSync('src/template.html','utf8').replaceAll('@total',fmt(total)).replaceAll('@unchecked',fmt(unchecked)).replaceAll('@flagged',fmt(flagged))
let rows='',buttons='',details=''
data.forEach(([label,n,title,desc],i)=>{
const flag='data-i="'+i+'" aria-pressed="'+(i===0)+'"'
buttons+='<button '+flag+' aria-label="'+label+', '+n+' records" style="top:'+((411+i*74)/8.1)+'%"></button>'
rows+='<button '+flag+'>'+label+'<b>'+n+'</b><span style="--pct:'+100*n/scale+'%"></span></button>'
details+='<section '+(i?'hidden':'')+'><strong>'+(100*n/flagged).toFixed(1)+'% </strong> of flagged records<h3>'+title+'</h3>'+desc.join(' ')+'</section>'
})
fs.writeFileSync('site/index.html',template.replace('@art',head+panels.map((p,i)=>'<g id="p'+i+'" '+(i?'display="none"':'')+'>'+p+'</g>').join('')+foot).replace('@btns',buttons).replace('@rows',rows).replace('@details',details))

if(process.argv.includes('--render')){
  for(let i=0;i<data.length;i++){
    execFileSync('inkscape',['--pipe','--export-width=2400','--export-filename=site/review-'+i+'.png'],{input:svg(i)})
  }
}
await import('./pack.mjs')
