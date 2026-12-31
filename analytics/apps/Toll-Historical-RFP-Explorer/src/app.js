'use strict';
const $=id=>document.getElementById(id), source=JSON.parse($('payload').textContent), jobs=source.jobs;
const create=(tag,t='',cls='')=>{const e=document.createElement(tag);e.textContent=t;if(cls)e.className=cls;return e};
const btn=(t,handler,cls)=>{const e=create('button',t,cls);e.type='button';e.onclick=handler;return e};
const icon=id=>{const e=document.createElementNS('http://www.w3.org/2000/svg','svg');e.setAttribute('aria-hidden','true');e.setAttribute('viewBox','0 0 24 24');const use=document.createElementNS(e.namespaceURI,'use');use.setAttribute('href','#'+id);e.append(use);return e};
const link=(text,url,cls)=>{let a=create('a',text,cls);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const fmt=n=>n.toLocaleString('en-US'),label=s=>s.charAt(0).toUpperCase()+s.slice(1);
const orgs={BATA:'Bay Area Toll Authority',NCTA:'North Carolina Turnpike Authority',PTC:'Pennsylvania Turnpike Commission',THEA:'Tampa Hillsborough Expressway Authority',RMTA:'Richmond Metropolitan Transportation Authority',DRJTBC:'Delaware River Joint Toll Bridge Commission',POHR:'Port of Hood River',SRTA:'State Road and Tollway Authority',VTA:'Santa Clara Valley Transportation Authority',IFA:'Indiana Finance Authority',RITBA:'Rhode Island Turnpike and Bridge Authority',GNOEC:'Greater New Orleans Expressway Commission',DelDOT:'Delaware Department of Transportation',DE:'Delaware Department of Transportation'};
const org=j=>Object.hasOwn(orgs,j.agency)?orgs[j.agency]:j.agency;
const title=j=>j.title.replace(/^REQUEST FOR PROPOSALS? FOR\s+/i,'').replace(/^PENNSYLVANIA TURNPIKE COMMISSION REQUEST FOR PROPOSALS? FOR\s+/i,'').trim()||j.title;
const text=t=>String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const indexed=['state','agency','year','topic','status'];
const ids=new Map(jobs.map(j=>[j.id,j]));
const files=j=>j.documents.filter(d=>d.url);
const displayDate=j=>j.year||'Undated';
const snippet=j=>j.evidence[0];
const money=v=>Number(v).toLocaleString('en-US',{style:'currency',currency:'USD'});
const ignored=new Set('the a of and for in an or to from on project professional consultant request proposal proposals services rfp engineering'.split(' '));
const keys=s=>new Set(text(s).split(' ').filter(w=>w.length>2&&!ignored.has(w)));
const weights=new Map();
for(const j of jobs){
 j.search=text([j.title,j.ref,j.id,j.agency,org(j),j.year,j.state,...j.topics,...j.evidence.map(e=>e.text),...j.documents.map(d=>d.title)].join(' '));
 j.keys=keys(j.title);for(const w of j.keys)weights.set(w,1+(weights.get(w)||0))
}
function related(j){
 return results.filter(a=>a!==j).map(a=>{
  const common=[...a.keys].filter(k=>j.keys.has(k)),topics=a.topics.filter(t=>t!=='Other scope'&&j.topics.includes(t));
  const score=common.reduce((v,k)=>v+Math.log(1+jobs.length/weights.get(k)),0)+topics.length*1.75;
  return {a,score,reason:[...topics,...common].slice(0,5).join(' • ')}
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,6)
}
let saved=new Set(),short=false,page=0,current=null,results=[],tab='Overview',noticeTimer;
const mobile=()=>window.matchMedia('(max-width:760px)').matches;
const perPage=7,storeKey='dw-rfp-v1-'+source.mode+(source.mode==='public'?source.asof+jobs.map(j=>j.title).join('').slice(0,75):'');
try{saved=new Set(JSON.parse(localStorage.getItem(storeKey)||'[]').filter(k=>ids.has(k)))}catch{}
function flash(s){clearTimeout(noticeTimer);$('notice').textContent=s;$('notice').hidden=false;noticeTimer=setTimeout(()=>$('notice').hidden=true,2600)}
function head(){
 $('savedCount').textContent=saved.size;$('short').setAttribute('aria-pressed',short);
 $('compare').title='Pick two or three saved projects to compare'
}
function save(j){
 if(saved.has(j.id)){saved.delete(j.id);flash('Removed from saved projects')}else{saved.add(j.id);flash('Saved for comparison')}
 try{localStorage.setItem(storeKey,JSON.stringify([...saved]))}catch{flash('Saved for this session only')}
 head();
 if(short&&!saved.has(j.id)){filter();return}
 for(const b of document.querySelectorAll('[data-pin]'))if(b.dataset.pin===j.id)pinState(b,j)
}
function pinState(b,j){
 const on=saved.has(j.id);b.setAttribute('aria-pressed',on);b.title=(on?'Remove from saved':'Save for comparison');
 b.setAttribute('aria-label',b.title+' · '+j.title);
 if(b.classList.contains('outline')){b.replaceChildren(icon('bookmark'),on?'Saved':'Save');b.classList.toggle('marked',on)}
}
function pin(j,full=false){const b=btn('',()=>save(j),full?'outline':'pin');b.dataset.pin=j.id;b.append(icon('bookmark'));pinState(b,j);return b}
function options(id,title,values){
 const control=$(id);control.replaceChildren(new Option(title,''));
 for(const v of [...new Set(values)].sort((a,b)=>id==='year'?(parseInt(b)||0)-(parseInt(a)||0):a.localeCompare(b)))control.add(new Option(id==='status'?label(v):v,v))
}
options('state','All jurisdictions',jobs.map(j=>j.state));
options('agency','All agencies',jobs.map(j=>j.agency));
options('year','All years',jobs.map(j=>String(displayDate(j))));
options('topic','All types',jobs.flatMap(j=>j.topics));
options('status','All decisions',jobs.map(j=>j.status));
const preview=source.mode==='preview',pub=source.mode==='public';
if(preview||pub){$('statusbox').hidden=true;document.querySelector('.filters').classList.add('simple')}
$('source').textContent=preview?'Historical archive preview · '+jobs.length+' records':(pub?'Selected listings':'PostgreSQL snapshot')+' · '+source.asof+' UTC';
$('basis').textContent=preview?'Archive preview from your Tolls History V3 collector index. References can be archive codes. The years are recorded project years. No current database decisions are shown.':pub?'Included records with eligible source links. Years are from the procurement record. Check the original solicitation before relying on an entry.':'Source: toll_history.rfp_screening. Years come from procurement records or a dated queue entry. Screening decisions describe toll relevance. They do not establish whether bids are open.';
function clear(useDefault=false){
 for(const id of indexed)$(id).value='';
 $('q').value='';$('sort').value='new';short=false;
 if(useDefault&&!pub&&!preview&&jobs.some(j=>j.status==='included'))$('status').value='included';
 filter()
}
function filter(){
 document.body.classList.remove('reading');
 const query=text($('q').value).split(' ').filter(Boolean);
 results=jobs.filter(j=>(!short||saved.has(j.id))&&indexed.every(id=>{
  const v=$(id).value;return !v||(id==='topic'?j.topics.includes(v):String(id==='year'?displayDate(j):j[id])===v)
 })&&query.every(q=>j.search.includes(q)));
 const mode=$('sort').value;
 results.sort((a,b)=>{
  const d=mode==='org'?org(a).localeCompare(org(b)):mode==='name'?0:mode==='new'?((b.year||0)-(a.year||0)):((a.year||9999)-(b.year||9999));
  return d||title(a).localeCompare(title(b))||a.id.localeCompare(b.id)
 });
 current=results[0];page=0;tab='Overview';head();list();detail()
}
function select(j,focus=false){
 current=j;page=Math.floor(results.indexOf(j)/perPage);tab='Overview';list();detail();
 document.body.classList.add('reading');
 if(mobile()||focus){$('detail').focus({preventScroll:true});$('detail').scrollIntoView({block:'start'})}
}
function list(){
 const count=results.length;
 $('n').textContent=fmt(count)+(short?' saved':'')+(count===1?' record':' records');
 $('csv').disabled=!count;
 const box=$('list');box.replaceChildren();
 if(!count){
  let e=create('div','','empty');e.append(create('h3',short?'No saved matches':'No matching records'),create('p',short?'Save a project with the bookmark control or clear your filters.':'Try a shorter search, a different year or all screening decisions.'),btn('Show all records',()=>clear(),'outline'));box.append(e)
 }
 for(const j of results.slice(page*perPage,(page+1)*perPage)){
  const r=create('div','','entry'+(current===j?' chosen':''));
  const b=btn('',()=>select(j),'item');b.setAttribute('aria-pressed',current===j);
  const m=create('span','','meta');m.append(create('b',j.state),'·',String(displayDate(j)));
  if(j.ref)m.append('·',create('span',j.ref));
  if(!preview&&!pub)m.append('·',label(j.status));
  const meta=create('span',j.agency+'   /   '+j.topics[0],'muted');
  b.append(m,create('strong',title(j)),meta);r.append(b,pin(j));box.append(r)
 }
 $('page').textContent=count?'Page '+(page+1)+' of '+Math.ceil(count/perPage):'0 results';
 $('prev').disabled=page===0;$('next').disabled=(page+1)*perPage>=count
}
function detail(){
 const d=$('detail');d.replaceChildren();d.scrollTop=0;d.hidden=!current;
 if(!current)return;
 const j=current,top=create('div','','inside'),line=create('div','','line');
 const back=btn('Back to results',()=>{document.body.classList.remove('reading');document.querySelector('.chosen .item')?.focus()});back.id='back';
 line.append(create('div',j.state+'   /   '+displayDate(j)+'   /   '+(preview?'Archive record':label(j.status)),'tag'),pin(j,true));
 top.append(back,line,create('h2',title(j)),create('p',org(j),'org'));
 const act=create('div','','actions'),src=files(j);
 if(src.length){let a=link('Open source',src[0].url,'primary');a.prepend(icon('links'));act.append(a)}
 else act.append(create('span','No external link recorded','muted'));
 act.append(btn('Print record',()=>window.print(),'outline'));top.append(act);
 const nav=create('div','','nav'),pane=create('div');pane.id='pane';
 for(const t of ['Overview','Sources','Similar']){
  const b=btn(t==='Sources'?'Sources ('+j.documents.length+')':t,()=>{tab=t;detail();$('detail').querySelector('.nav [aria-pressed=true]').focus({preventScroll:true})});
  b.setAttribute('aria-pressed',tab===t);nav.append(b)
 }
 d.append(top,nav,pane);
 if(tab==='Overview'){
  let cells=create('div','','info');
  const facts=[['Reference',j.ref||'Not recorded'],['Project type',j.topics.join(' · ')],['Recorded year',displayDate(j)],['Jurisdiction',j.state]];
  if(!pub&&!preview)facts.push(['Database job',j.id]);
  if(j.award)facts.push(['Verified award',money(j.award.usd)]);
  for(const [name,value] of facts){let e=create('div');e.append(create('span',name),create('b',value));cells.append(e)}
  pane.append(cells);
  if(j.award)pane.append(link('Award evidence · '+j.award.locator,j.award.url,'file'));
  if(j.evidence.length){
   const e=snippet(j);pane.append(create('h3',e.kind),create('blockquote','… '+e.text+' …'));
   const doc=j.documents[e.doc];pane.append(create('div',[e.where,'Source '+(e.doc+1)].filter(Boolean).join(' · '),'muted'));
  }else if(!pub)pane.append(create('h3','Document evidence'),create('p','No indexed passage is available for this record. Check the source for the full scope.','muted'));
  if(j.reason)pane.append(create('h3','Screening rationale'),create('p',j.reason));
 }else if(tab==='Sources'){
  if(!j.documents.length)pane.append(create('p','No solicitation documents were linked to this job.'));
  j.documents.forEach((doc,i)=>{
   const e=create('div','','file');
   const name=doc.url?new URL(doc.url).hostname:'No eligible source URL';
   e.append(create('b','Source '+(i+1)+' · '+name));
   if(doc.title&&doc.title!==j.title)e.append(create('p',doc.title));
   if(doc.status)e.append(create('p','Extraction: '+doc.status,'muted'));
   if(doc.url)e.append(link('Open original link',doc.url));
   for(const ev of j.evidence.filter(x=>x.doc===i))e.append(create('blockquote','… '+ev.text+' …'),create('p',[ev.kind,ev.where].filter(Boolean).join(' · '),'muted'));
   pane.append(e)
  })
 }else{
  const candidates=related(j);
  pane.append(create('p',candidates.length?'Shared topics and title terms within the current results.':'No shared topics or title terms in these results. Broaden the filters to compare more projects.','muted'));
  for(const {a,reason} of candidates){
   let b=btn('',()=>select(a,true),'relative');b.append(create('b',title(a)),create('div',a.state+' · '+displayDate(a)+' · '+a.agency),create('p','Shared: '+reason,'muted'));pane.append(b)
  }
 }
}
function compare(){
 const available=[...saved].map(k=>ids.get(k)).filter(Boolean);
 const table=$('comparison');table.replaceChildren();
 $('compareHelp').textContent=available.length<2?'Save at least two projects using the bookmark control.':'Choose two or three saved projects for side-by-side review.';
 if(available.length>=2){
  let chosen=available.slice(0,3),pick=create('div','','pick'),grid=create('div');table.append(pick,grid);
  const draw=()=>{
   grid.replaceChildren();
   if(chosen.length<2){grid.append(create('p','Select at least two projects.'));return}
   const matrix=create('table');
   for(const [name,get] of [['Project',title],['Agency',org],['Jurisdiction',j=>j.state],['Year',displayDate],['Reference',j=>j.ref||'—'],['Scope tags',j=>j.topics.join(', ')],['Evidence',j=>snippet(j)?.text||'No indexed excerpt'],['Verified award',j=>j.award?money(j.award.usd):'Not supplied'],['Source',j=>files(j).length?link('Open source',files(j)[0].url):'No link']]){
    const row=create('tr');row.append(create('th',name));
    for(const j of chosen){const cell=create('td');cell.append(get(j));row.append(cell)}
    matrix.append(row)
   }
   grid.append(matrix)
  };
  for(const j of available){
   const l=create('label'),c=create('input');c.type='checkbox';c.checked=chosen.includes(j);
   c.onchange=()=>{if(c.checked&&chosen.length===3){c.checked=false;$('compareHelp').textContent='Remove one selection to compare another project.';return}
    chosen=c.checked?[...chosen,j]:chosen.filter(x=>x!==j);$('compareHelp').textContent='Choose two or three projects.';draw()};
   l.append(c,j.agency+' · '+title(j));pick.append(l)
  }
  draw()
 }
 $('dialog').showModal()
}
function csv(){
 const esc=x=>{let s=String(x??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 const rows=[['id','title','agency','jurisdiction','year','reference','status','topic','sources','verified_award_usd','award_source','award_locator'],...results.map(j=>[j.id,j.title,j.agency,j.state,j.year,j.ref,j.status,j.topics.join(' | '),files(j).map(d=>d.url).join(' | '),j.award?.usd,j.award?.url,j.award?.locator])];
 const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(esc).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 let a=link('Save',url);a.download='historical-rfps-'+source.mode+'.csv';a.removeAttribute('target');a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
$('compare').onclick=compare;$('close').onclick=()=>$('dialog').close();$('csv').onclick=csv;
$('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);
function turn(n){page+=n;current=results[page*perPage];tab='Overview';list();detail();document.body.classList.remove('reading');$('list').scrollIntoView({block:'start'})}
$('short').onclick=()=>{short=!short;if(short){for(const f of indexed)$(f).value='';$('q').value=''}filter()};
for(const id of [...indexed,'sort'])$(id).onchange=filter;
$('reset').onclick=()=>clear();$('q').oninput=filter;$('search').onsubmit=e=>{e.preventDefault();filter();document.querySelector('.context').scrollIntoView({block:'start'})};
clear(true);
