'use strict';
const $=id=>document.getElementById(id),D=window.DB,priv=D.private,views={"audit": ["AI Classification Confidence & Audit Explorer", "Inspect classification decisions, supporting passages and contradictory votes.", "Research"], "sources": ["Source Document Explorer", "Trace an RFP or requirement to its original solicitation and location.", "Research"], "quality": ["Data Quality & Exception Dashboard", "Investigate pricing anomalies and gaps in the available evidence.", "Pricing"], "estimate": ["Interactive Pricing Estimator", "Build a preliminary cost range from comparable historical prices.", "Pricing"], "agencies": ["Agency Intelligence Explorer", "Compare solicitation coverage, source availability and geographic gaps.", "Research"], "firms": ["Bidder performance", "Compare award share, win rates and participation over time.", "Bidding"], "matrix": ["Requirements traceability matrix", "Connect each obligation to its owner, proposal response and test evidence.", "Bidding"], "similar": ["Document similarity", "Rank procurements by their titles and available document excerpts.", "Research"], "reconcile": ["Price reconciliation", "Inspect verification evidence, unusual amounts and reconciliation history.", "Pricing"]},el=(tag,t,cls)=>{let n=document.createElement(tag);n.textContent=t??'';if(cls)n.className=cls;return n},uniq=a=>[...new Set(a.filter(Boolean))],by=(a,f)=>{let g=new Map;for(let r of a){let k=f(r);if(!g.has(k))g.set(k,[]);g.get(k).push(r)}return g},num=n=>typeof n==='number'?n.toLocaleString('en-US'):n,money=n=>n==null?'—':Number(n).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}),pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—',norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),quant=(a,p)=>{let x=[...a].sort((a,b)=>a-b),i=p*(x.length-1);return x.length?x[Math.floor(i)]+(x[Math.ceil(i)]-x[Math.floor(i)])*(i%1):null};
function link(text,url){let a=el('a',text);a.href=url;return a}
function button(t,fn){let n=el('button',t);n.onclick=fn;return n}
function options(s,arr,first){s.replaceChildren();if(first)s.add(new Option(first,''));for(let v of arr)s.add(new Option(v,v))}
function download(arr,name){if(!arr.length)return;let keys=uniq(arr.flatMap(Object.keys)),cell=x=>{let s=String(x??'');return '"'+(/^\s*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'},csv=[keys,...arr.map(r=>keys.map(k=>r[k]))].map(r=>r.map(cell).join(',')).join('\r\n'),a=link('',URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'})));a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2500)}
function field(box,name,choices,value){let n=el(choices?'select':'input'),l=el('label',name);if(choices)options(n,choices);n.value=value??'';l.append(n);box.append(l);return n}
const T=$('tools'),detail=$('detail'),modes=Object.keys(views),store='toll-studio-v3-'+(priv?'pg':'public');
let saved={};try{saved=JSON.parse(localStorage.getItem(store)||'{}')}catch{}
function persist(){try{localStorage.setItem(store,JSON.stringify(saved))}catch{$('warn').textContent='Browser storage unavailable. Export your changes before closing.'}}
let page=0,view,records,visible,active;
function add(name,sub,state,tag,fields={},urls=[],id='',risk=false){records.push({name:name||'Untitled',sub,state:state||'Unknown',tag,fields,urls,id,risk})}
function flat(r){return {record:r.name,context:r.sub,state:r.state,category:r.tag,...r.fields,links:r.urls.join(' | '),...saved[r.id]}}
function metrics(obj){$('kpi').replaceChildren(...Object.entries(obj).map(([k,v])=>{let n=el('div');n.append(el('small',k),el('b',num(v)));return n}))}
function note(t){T.append(el('p',t))}
function jump(k){T.append(link(views[k][0]+' ↗','#'+k))}
function fill(){
 options($('state'),uniq(records.map(x=>x.state)).sort(),'All states');options($('filter'),uniq(records.map(x=>x.tag)).sort(),'All categories');search()
}
function search(){let q=norm($('q').value);visible=records.filter(r=>(!$('state').value||r.state===$('state').value)&&(!$('filter').value||r.tag===$('filter').value)&&(!q||norm(Object.values(flat(r)).join(' ')).includes(q)));page=0;show()}
function show(){
 $('count').textContent=(visible.length?num(page*12+1)+'–'+num(Math.min(page*12+12,visible.length))+' of ':'')+num(visible.length)+' records';
 $('prev').disabled=!page;$('next').disabled=(page+1)*12>=visible.length;$('export').disabled=!visible.length;
 let list=$('rows');list.replaceChildren();detail.replaceChildren();
 for(let r of visible.slice(page*12,page*12+12)){
 let b=button('',()=>open(r,b,true)),n=el('span');n.append(el('strong',r.name),el('small',[r.state,r.sub].filter(Boolean).join(' · ')));b.className='item';b.append(n,el('span',r.tag,'tag'+(r.risk?' risk':'')));list.append(b)}
 if(list.firstChild)open(visible[page*12],list.firstChild,false);else{list.append(el('p','No matching records. Check your filters and the available source data.'));detail.append(el('p','Choose a record to inspect the evidence.'))}
}
function open(r,b,scroll){
 document.querySelector('.item.on')?.classList.remove('on');b.classList.add('on');active=r;
 detail.replaceChildren(el('small',r.tag.toUpperCase()),el('h2',r.name),el('p',r.sub));
 let dl=el('dl');for(let [k,v] of Object.entries(r.fields)){if(v!==null&&v!==undefined&&v!=='')dl.append(el('dt',k),el('dd',v))}detail.append(dl);
 for(let [i,url] of uniq(r.urls).entries())if(/^https?:\/\//i.test(url)){let a=link('Open source '+(i+1)+' ↗',url);a.target='_blank';a.rel='noopener noreferrer';detail.append(a)}
 if(view==='similar')detail.append(button('Use as reference',()=>{$('anchor').value=r.id;$('anchor').onchange();window.scrollTo(0,0)}))
 if(r.id&&['audit','learn','matrix','duplicates'].includes(view)&&(priv||view==='matrix')){
 let form=el('section'),old=saved[r.id]||{},fields={};detail.append(form);form.append(el('h3',view==='matrix'?'Compliance & lifecycle':'Human review'));
 let schema=view==='matrix'?{Owner:null,Compliance:['Unassessed','Compliant','Partial','Gap','Not applicable'],Stage:['Capture','Proposal','Design','FAT','OIT','SIT','SAT','Acceptance','Closed'],'Response reference':null,'Test ID':null,'Evidence reference':null,'Due date':null}:view==='duplicates'?{Reviewer:null,Disposition:['Pending','Duplicate','Separate procurements','Shared attachment']}:{Reviewer:null,Label:['Pending','Included','Excluded','Uncertain'],Partition:['Training','Validation','Hold out']};
 for(let [k,v] of Object.entries({...schema,Notes:null}))fields[k]=field(form,k,v,old[k]||v?.[0]||'');
 let msg=el('p');form.append(button('Save locally',()=>{if(fields.Reviewer&&!fields.Reviewer.value.trim()){msg.textContent='Enter reviewer name.';return}
 saved[r.id]=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()]));saved[r.id].Saved=new Date().toISOString();persist();msg.textContent='Saved for this browser. Export CSV for a permanent copy.';if(view==='matrix'||view==='learn'){r.tag=fields.Compliance?.value||fields.Label.value;b.lastChild.textContent=r.tag}
 }),msg)}
 detail.scrollTop=0;if(scroll&&innerWidth<801)detail.scrollIntoView({behavior:'smooth'})
}
$('prev').onclick=()=>{page--;show()};$('next').onclick=()=>{page++;show()};$('q').oninput=$('filter').onchange=$('state').onchange=search;$('reset').onclick=()=>{$('q').value='';build()};$('export').onclick=()=>download(visible.map(flat),view);
function build(){
 view=location.hash.slice(1);if(!views[view])view='audit';$('nav').value=view;records=[];T.replaceChildren();$('q').value='';
 let [title,desc,group]=views[view],i=['Research','Bidding','Pricing','Operations'].indexOf(group);
 document.title=title+' | DataWorksWithAI';document.querySelector('h1').textContent=title;$('intro').textContent=desc;$('group').textContent=(priv?'Private · PostgreSQL':'Public · CSV')+'   /   '+group;
 document.body.style.setProperty('--ink',['#153f37','#51263c','#432d24','#27273f'][i]);document.body.style.setProperty('--photo','url('+['crossing','gantry','interchange','truss'][i]+'.webp)');
 $('foot').textContent=(priv?'Saved database reports · '+D.stamp:'Public sample · Check original agency documents before relying on results.')+' · Totals cover the full view. CSV exports follow filters.';
 $('warn').textContent=(D.warnings||[]).join(' · ');
 const jobs=D.rfps,docs=jobs.flatMap(j=>j.documents.map(x=>({...x,j}))),missing=jobs.filter(j=>!j.documents.length),prices=D.prices.filter(p=>p.status!=='retired');
 const audit=j=>{
 let a=j.audit,v=j.votes||[],flags=a?.flags||'',conflict=v.some(x=>['included','excluded'].includes(x.decision)&&x.decision!==j.status)||/contradict/i.test(flags);
 let tag=conflict?'Contradiction':a?.outcome==='inspect'?'Review needed':a?.outcome==='no automatic flag'?'No automatic flag':j.status==='uncertain'?'Uncertain':priv?'Awaiting audit':'Unscored';
 return {tag,flags,confidence:conflict||tag==='Review needed'||tag==='Uncertain'?'Low support':tag==='No automatic flag'&&v.some(x=>x.quote&&x.locator&&x.decision===j.status)?'Supported':'Insufficient evidence'}}
 const jid=j=>'rfp:'+JSON.stringify([j.id,j.revision,j.status]);
 const urls=j=>j.documents.map(x=>x.url).filter(Boolean);
 const evidence=j=>(j.evidence||[]).map(x=>[x.where,x.text].filter(Boolean).join(' · ')).join('\n');
 if(['audit','learn'].includes(view)){
 let learn=view==='learn',labeled=jobs.filter(j=>saved[jid(j)]?.Label&&saved[jid(j)].Label!=='Pending');
 for(let j of jobs){let {tag,flags,confidence}=audit(j),id=jid(j);
 add(j.title,[j.agency,j.ref,j.status].filter(Boolean).join(' · '),j.state,learn?saved[id]?.Label||'Pending':tag,{'RFP ID':j.id,Revision:j.revision,Classification:j.status,Confidence:confidence,Audit:tag,Flags:flags,Checked:j.audit?.checked,Reason:j.reason,'Model decisions':(j.votes||[]).map(x=>[x.model,x.decision,x.locator,x.quote].filter(Boolean).join(' · ')).join('\n'),Evidence:evidence(j)},urls(j),id,confidence==='Low support')}
 records.sort((a,b)=>Number(!!saved[a.id]?.Label&&saved[a.id].Label!=='Pending')-Number(!!saved[b.id]?.Label&&saved[b.id].Label!=='Pending')||+b.risk-+a.risk);
 metrics(learn?{'Screened':jobs.length,'Reviewed':labeled.length,'Training':labeled.filter(j=>saved[jid(j)].Partition==='Training').length,'Validation':labeled.filter(j=>saved[jid(j)].Partition==='Validation').length}:{'RFPs':jobs.length,'Audited':jobs.filter(j=>j.audit).length,'Low support':priv||jobs.some(j=>j.audit)?records.filter(x=>x.risk).length:'—','Contradictions':priv||jobs.some(j=>j.audit)?records.filter(x=>x.tag==='Contradiction').length:'—'});
 note(priv?'Low support means a contradiction, an audit flag or an uncertain decision. Supported means a clear audit with a matching cited vote. These are evidence checks, not probabilities. Search by model or flag.':'This view uses only published votes linked by archive ID. Unscored means there is no evidence for a confidence rating.');
 if(priv){jump(learn?'audit':'learn');for(let k of ['Training','Validation','Hold out']){let rows=records.filter(r=>saved[r.id]?.Partition===k&&['Included','Excluded'].includes(saved[r.id]?.Label));let b=button(k+' CSV · '+rows.length,()=>download(rows.map(r=>({id:r.fields['RFP ID'],revision:r.fields.Revision,title:r.name,text:r.fields.Evidence,...saved[r.id]})),k));b.disabled=!rows.length;T.append(b)}
 note('Labels stay in this browser. Reopen the view after saving to refresh counts. Only human decisions of Included or Excluded enter split exports.')}
 }
 if(view==='learn'){
 const text=j=>j.title+' '+evidence(j),tokens=j=>uniq(norm(text(j)).split(' ').filter(w=>w.length>2)),group=l=>jobs.filter(j=>saved[jid(j)]?.Label===l&&saved[jid(j)]?.Partition==='Training'),yes=group('Included'),no=group('Excluded');
 let stats=el('p');T.append(stats);
 const train=button('Train text classifier',()=>{
 let lex=new Map,totals=[0,0];[no,yes].forEach((group,i)=>group.forEach(j=>{for(let w of tokens(j)){if(!lex.has(w))lex.set(w,[0,0]);lex.get(w)[i]++;totals[i]++}}));
 const model=Array.from(lex,([term,[n,y]])=>({term,weight:Math.log((y+1)/(totals[1]+lex.size))-Math.log((n+1)/(totals[0]+lex.size))})),bias=Math.log(yes.length/no.length),weights=new Map(model.map(w=>[w.term,w.weight])),map=new Map(records.map(r=>[r.id,r]));
 let hits=0,tests=0;
 for(let j of jobs){let r=map.get(jid(j)),label=saved[r.id];if(['Training','Hold out'].includes(label?.Partition)&&['Included','Excluded'].includes(label?.Label))continue;
 let margin=bias+tokens(j).reduce((s,w)=>s+(weights.get(w)||0),0),guess=margin>=0?'Included':'Excluded';r.fields['Trial prediction']=guess;r.fields['Log odds']=margin.toFixed(3);r.margin=Math.abs(margin);
 if(label?.Partition==='Validation'&&['Included','Excluded'].includes(label.Label)){tests++;if(guess===label.Label)hits++}}
 records.sort((a,b)=>(a.margin??Infinity)-(b.margin??Infinity));search();
 stats.textContent='Trial model · '+lex.size+' terms · '+(tests?hits+' of '+tests+' correct on validation':'No validation labels available')+'. Lowest margins first. Predictions do not change the database.';
 if(train.nextElementSibling?.tagName==='BUTTON')train.nextElementSibling.remove();train.after(button('Export weights',()=>download([{term:'(intercept)',weight:bias},...model],'trial-model')))
 });
 T.append(train);train.disabled=Math.min(yes.length,no.length)<2;
 note('Local naive Bayes uses titles and excerpts. Label at least two training records per class, then reload the view. Hold-out labels are excluded.');T.append(button('Refresh labels',build))
 }
 if(['sources','recovery'].includes(view)){
 for(let j of jobs)for(let x of j.documents.length?j.documents:[{}]){
 let tag=!x.url&&!x.sha?'Missing source':x.status==='parsed'?'Parsed':x.status||(!priv?'Linked':'Awaiting extraction');
 if(view==='recovery'&&tag==='Parsed')continue;
 add(x.title||j.title,j.agency+' · '+(j.ref||j.id),j.state,tag,{RFP:j.title,Reference:j.ref,'Document hash':x.sha,'RFP evidence':evidence(j),'Next check':tag==='Missing source'?'Locate the original notice and attachments':tag==='Parsed'?'Check the cited passages':'Check availability and readable text'},[x.url],'',tag!=='Parsed'&&priv)}
 for(let r of view==='sources'?D.clauses:[])add(r.project,r.agency+' · '+r.locator,r.state,'Requirement',{Clause:r.requirement,Location:r.locator},[r.source_url]);
 metrics({'RFPs':jobs.length,'Linked documents':docs.length,'Without documents':missing.length,'Parsed':priv?docs.filter(d=>d.status==='parsed').length:'—'});jump('agencies');jump('audit')
 }
 if(view==='agencies'){
 for(let a of by(jobs,j=>JSON.stringify([j.state,j.agency])).values()){
 let j=a[0],n=a.filter(x=>!x.documents.length).length;
 add(j.agency,a.length+' RFPs · '+(a.length-n)+' linked',j.state,n?'Coverage gap':'Linked',{RFPs:a.length,'No documents':n,Included:priv?a.filter(x=>x.status==='included').length:'—','Linked coverage':pct(a.length-n,a.length),'Years':uniq(a.map(x=>x.year)).sort().join(', '),'Solicitations':a.map(x=>x.title).join('\n')},a.flatMap(urls).slice(0,8),'',!!n)}
 let gaps='AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ').filter(st=>!jobs.some(j=>String(j.state).split('/').includes(st)));
 metrics({Agencies:uniq(jobs.map(x=>x.agency)).length,'States present':50-gaps.length,'No RFPs listed':gaps.length,'Without documents':missing.length});note('States absent from this RFP register · '+(gaps.join(', ')||'None')+'. Coverage reflects the selected archive.');jump('sources')
 }
 if(view==='duplicates'){
 for(let [criterion,get] of [['Same document',()=>by(docs.filter(d=>d.sha),d=>d.sha)],['Same reference',()=>by(jobs.filter(j=>j.ref),j=>norm(j.agency)+'|'+norm(j.ref))],['Same title',()=>by(jobs.filter(j=>j.title),j=>norm(j.agency)+'|'+norm(j.title))]]){
 for(let [k,set] of get()){let a=uniq(set.map(x=>x.j||x));if(a.length<2)continue;
 add(a[0].title,a.length+' records · '+a[0].agency,a[0].state,criterion,{Key:k,Matches:a.map(j=>[j.id,j.ref,j.year,j.title].join(' · ')).join('\n')},a.flatMap(urls),'dup:'+criterion+k+JSON.stringify(a.map(j=>j.id)),true)}}
 metrics({Groups:records.length,Shared:records.filter(r=>r.tag==='Same document').length,References:records.filter(r=>r.tag==='Same reference').length,Titles:records.filter(r=>r.tag==='Same title').length});note('Shared attachments and recurring contracts can be legitimate. Review each group before merging any records.')
 }
 if(view==='health'){
 let h=D.health?.[0]||{};metrics({Size:h.size||'—',Connections:h.connections??'—','Lock waiters':h.lock_waiters??'—','Cache hit':h.cache_hit_pct==null?'—':h.cache_hit_pct+'%'});
 note('Deadlocks since statistics reset · '+(h.deadlocks??'Unavailable')+'   /   Reset time · '+(h.stats_reset||'Unknown')+'. Row counts are PostgreSQL estimates.');
 for(let t of D.tables)add(t.name,num(t.estimated_rows)+' estimated rows','Database',+t.dead_rows?'Dead tuples':'No dead tuples',t);jump('quality');jump('recovery')
 }
 if(['quality','reconcile'].includes(view)){
 let qa=view==='quality',ledger=by(D.ledger||[],r=>r.record_key),types=by(prices,p=>p.kind),dups=by(prices,p=>JSON.stringify([p.agency,p.ref||p.job,norm(p.vendor),p.kind,+p.usd])),limits=new Map;
 for(let [key,a] of types){let xs=a.map(x=>+x.usd).filter(x=>x>0);if(xs.length>=5){let l=quant(xs,.25),h=quant(xs,.75);limits.set(key,h+1.5*(h-l))}}
 for(let p of prices){
 let flags=[],k=JSON.stringify([p.agency,p.ref||p.job,norm(p.vendor),p.kind,+p.usd]);
 if(p.status==='review')flags.push('Held');if(!(p.usd>0)||p.usd>1e10)flags.push('Amount');if(p.usd>limits.get(p.kind))flags.push('Outlier');
 if((p.ref||p.job)&&p.vendor&&p.vendor!=='Unknown'&&dups.get(k).length>1)flags.push('Possible duplicate');
 if(!p.ref&&!p.job)flags.push('Missing reference');if(!p.url||!p.locator)flags.push('Incomplete citation');
 if(qa&&!flags.length)continue;
 let history=ledger.get(p.id)||[];
 add(p.title||p.ref||p.id,(p.vendor||'Unknown')+' · '+money(p.usd)+' · '+p.kind,p.state,flags.includes('Possible duplicate')?'Possible duplicate':flags.includes('Outlier')?'Outlier':flags[0]||p.status,{Reference:p.ref,Amount:p.usd,Status:p.status,Flags:flags.join(', '),Reason:p.reason,'Verification basis':p.status==='verified'?'Source and eligibility checks passed':p.status==='Reconciled'?'Line totals match only':'Review evidence',Location:p.locator,Excerpt:p.excerpt,'Reconciliation history':history.map(x=>x.checked+' · '+x.status+' · '+x.reason).join('\n')||'No change history supplied'},[p.url],'',!!flags.length)}
 if(priv&&qa)for(let j of jobs){let a=audit(j);if(a.confidence==='Low support'||!j.documents.length)add(j.title,j.agency,j.state,!j.documents.length?'Missing source':a.tag,{Reason:j.reason,Flags:a.flags,Classification:j.status},urls(j),'',true)}
 if(priv&&!qa){
 for(let p of D.accepted)add(p.project,p.vendor+' · '+money(p.amount_usd),p.state,'Source checked',{Reference:p.reference,Amount:p.amount_usd,Locator:p.locator,'Line total':p.line_total_usd},[p.source_url]);
 for(let p of D.issues)add(p[1],p[3]+' · '+money(p[4]),'Unknown','Source exception',{Agency:p[0],Reason:p[5],Location:p[7]},[p[6]],'',true)}
 metrics({'Price rows':prices.length,'Exceptions':records.filter(x=>x.risk).length,'Possible duplicates':records.filter(x=>x.tag==='Possible duplicate').length,'High outliers':records.filter(x=>x.tag==='Outlier').length});
 note('High outliers exceed the upper quartile by 1.5 interquartile ranges within price type (minimum five positive amounts). A duplicate matches agency, reference, vendor, type and amount. Flags can overlap.');jump(qa?'reconcile':'quality');if(priv&&qa){jump('health');jump('recovery');jump('duplicates')}
 }
 if(view==='estimate'){
 let pool=prices.concat((D.accepted||[]).map(p=>({agency:p.agency,ref:p.reference,year:p.year,kind:'Source checked · '+p.price_type,vendor:p.vendor,state:p.state,title:p.project,usd:p.amount_usd,url:p.source_url,locator:p.locator,status:'verified'}))).filter(p=>p.usd>0&&p.usd<=1e10&&['verified','Reconciled'].includes(p.status)&&p.url&&p.locator);
 let type=field(T,'Price basis',uniq(pool.map(x=>x.kind)).sort(),pool.some(x=>x.kind==='award')?'award':pool[0]?.kind),st=field(T,'Jurisdiction',['All',...uniq(pool.map(x=>x.state)).sort()],'All'),keyword=field(T,'Scope contains'),factor=field(T,'Adjustment (%)',null,0);factor.type='number';factor.min=-100;factor.max=1000;
 note('Median per procurement, then quartiles across procurements. One price type at a time. The estimate applies your percentage to the median. Fewer than three projects yields no estimate. Bid totals are not award values.');
 function calc(){records=[];let a=pool.filter(p=>p.kind===type.value&&(st.value==='All'||p.state===st.value)&&norm(p.title).includes(norm(keyword.value))&&(p.job||p.ref)),xs=[];
 for(let group of by(a,p=>JSON.stringify([p.agency,p.job||p.ref,p.year])).values()){
 let p=group[0],mid=quant(group.map(x=>+x.usd),.5);xs.push(mid);add(p.title,p.agency+' · '+money(mid),p.state,p.kind,{Reference:p.ref,Year:p.year,Observations:group.length,Median:money(mid),Basis:p.status,Amounts:group.map(x=>money(x.usd)).join(', ')},group.map(x=>x.url))}
 let ok=xs.length>=3&&factor.checkValidity()&&factor.value!=='',adj=1+Number(factor.value)/100;
 metrics({Projects:xs.length,'Adjusted low · P25':ok?money(quant(xs,.25)*adj):'—','Adjusted median':ok?money(quant(xs,.5)*adj):'—','Adjusted high · P75':ok?money(quant(xs,.75)*adj):'—'});fill()}
 for(let n of [type,st,keyword,factor])n.oninput=calc;note('The search controls below filter the evidence list only.');calc();return
 }
 if(view==='firms'){
 const a=D.people,ref=x=>JSON.stringify([x.agency,x.ref]),won=by(a.filter(x=>x.role==='award'),ref),bids=a.filter(x=>x.role==='bid');
 for(let [name,rows] of by(a,x=>x.display_name||x.name_as_listed)){
 let bid=uniq(rows.filter(x=>x.role==='bid').map(ref)),wins=uniq(rows.filter(x=>x.role==='award').map(ref)),known=bid.filter(k=>won.has(k)),years=[...by(rows,x=>x.year||'Undated')].sort().map(([y,g])=>y+' · '+uniq(g.filter(x=>x.role==='bid').map(ref)).length+' bids / '+uniq(g.filter(x=>x.role==='award').map(ref)).length+' wins');
 add(name,bid.length+' bids · '+wins.length+' awards',uniq(rows.map(x=>x.state)).join('/'),wins.length?'Award listed':'Bids only',{'Award share':pct(wins.length,won.size),'Win rate':pct(known.filter(k=>wins.includes(k)).length,known.length),'Known outcomes':known.length,'Annual trend':years.join('\n'),Contracts:uniq(rows.map(x=>x.title)).join('\n')},rows.map(x=>x.source))}
 metrics({Firms:records.length,Procurements:uniq(a.map(ref)).length,'Bid projects':uniq(bids.map(ref)).length,'With awards':won.size});note('Share counts projects with a listed award. Joint awards can count for several firms. Win rate uses only bids with a known award on the same agency and reference.');records.sort((a,b)=>parseInt(b.sub)-parseInt(a.sub))
 }
 if(view==='matrix'){
 for(let r of D.clauses){
 let id='clause:'+JSON.stringify([r.agency,r.rfp_id,r.locator,r.requirement]),s=saved[id]||{};
 add(r.requirement,r.agency+' · '+r.rfp_id+' · '+r.locator,r.state,s.Compliance||'Unassessed',{Solicitation:r.rfp_id,Project:r.project,Location:r.locator,Clause:r.requirement,Stage:s.Stage||'Capture'},[r.source_url],id,s.Compliance==='Gap')}
 metrics({Requirements:records.length,Compliant:records.filter(x=>x.tag==='Compliant').length,Gaps:records.filter(x=>x.tag==='Gap').length,Closed:records.filter(x=>saved[x.id]?.Stage==='Closed').length});note('Select a clause to link the proposal response, test, stage and acceptance evidence. This separate register stays in your browser. Export the matrix before moving devices.');T.append(button('Refresh totals',build))
 }
 if(view==='similar'){
 let a=[...D.projects,...jobs.map(j=>({...j,reference:j.ref,text:evidence(j),source_url:urls(j)[0]}))],df=new Map;
 let vectors=a.map(j=>{let terms=norm(j.title+' '+(j.text||'')).split(' ').filter(w=>w.length>2&&!['and','for','the','with','from','shall','that'].includes(w)),m=new Map;for(let w of terms)m.set(w,(m.get(w)||0)+1);for(let w of m.keys())df.set(w,(df.get(w)||0)+1);return m});
 for(let m of vectors){let sum=0;for(let [w,t] of m){let v=(1+Math.log(t))*(1+Math.log((1+a.length)/(1+df.get(w))));m.set(w,v);sum+=v*v}for(let [w,v] of m)m.set(w,v/Math.sqrt(sum))}
 let anchor=field(T,'Reference project',[],'' );anchor.id='anchor';a.forEach((r,i)=>anchor.add(new Option(r.title+' · '+r.agency,i)));
 note('Cosine similarity on TF-IDF weighted titles and available excerpts. The score measures shared language, not cost or eligibility.');
 let feedback=new Map();
 note('Mark matches to teach the ranking which terms matter. Feedback applies to this reference during this session.');
 function update(){records=[];let seed=vectors[anchor.value];if(!seed){metrics({Projects:0});fill();return}
 seed=new Map(seed);
 for(let [key,weight] of feedback)for(let [w,t] of vectors[key])seed.set(w,Math.max(0,(seed.get(w)||0)+weight*t));
 let length=Math.sqrt([...seed.values()].reduce((s,x)=>s+x*x,0))||1;for(let [k,v] of seed)seed.set(k,v/length);
 a.forEach((r,i)=>{if(i==anchor.value||r.title===a[anchor.value].title&&r.agency===a[anchor.value].agency)return;
 let overlap=[...vectors[i].keys()].filter(w=>seed.has(w)),score=overlap.reduce((n,w)=>n+seed.get(w)*vectors[i].get(w),0);
 if(score>0)add(r.title,r.agency+' · '+pct(score,1),r.state,score>=.4?'Closer match':'Related',{Score:score.toFixed(4),Terms:overlap.join(', '),Reference:r.reference,Excerpt:r.text},[r.source_url],String(i))});records.sort((x,y)=>y.fields.Score-x.fields.Score);metrics({Indexed:a.length,Matches:records.length,'Closest score':pct(+records[0]?.fields.Score||0,1),'With excerpts':a.filter(r=>r.text).length});fill()};anchor.onchange=()=>{feedback.clear();update()};T.append(button('Relevant',()=>{if(visible.length){feedback.set(active.id,.6);update()}}),button('Unrelated',()=>{if(visible.length){feedback.set(active.id,-.35);update()}}),button('Clear feedback',()=>anchor.onchange()));anchor.onchange();return
 }
 fill()
}
for(let k of modes)$('nav').add(new Option(views[k][0],k));$('nav').onchange=()=>location.hash=$('nav').value;window.onhashchange=build;build()
