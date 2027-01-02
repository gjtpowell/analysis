'use strict';
const $=id=>document.getElementById(id), defaults="id,category,name,description,path,coverage\nexplorer,Research,Historical RFP Explorer,\"Search past solicitations by agency, year and scope. Open the original documents.\",../toll_historical_rfp_explorer_public/index.html,Historical listings with source links. References can be archive labels.\nfinder,Research,Comparable Procurement Finder,Find similar projects and see which scope terms they share.,../toll_comparable_procurement_finder_public/index.html,Similarity uses scope terms. Check project size and contract terms before comparing costs.\nmap,Research,Nationwide RFP Coverage,See which states appear in the archive and where documents still need review.,../toll_rfp_coverage_public/index.html,The map shows archive coverage. Missing data does not mean a state had no procurements.\nbidder,Bidding,Competitor & Bidder Intelligence,See who submitted bids and where two firms competed for the same contract.,../bidder_intelligence_public/index.html,The sample covers Maine Turnpike bid tabulations and award listings. Bidder and winner are distinct roles.\npricing,Pricing,Verified Historical Pricing,Check individual bid amounts against line totals and source references.,../toll_verified_historical_pricing_public/index.html,The sample contains Maine Turnpike bids. An arithmetic match does not establish an award or a human verification.\nanalyzer,Bidding,RFP Requirements Analyzer,\"Assign clauses to owners, record questions and export a response matrix.\",../toll_rfp_requirements_analyzer_public/index.html,Selected PDF excerpts only. Confirm obligations and amendments in the original solicitation.\naward,Pricing,Toll Award Explorer,Compare cost per lane and test how lane count affects a project estimate.,../toll_award_explorer_public/index.html,This calculator uses fictional scenarios. Its figures are unsuitable for bid estimates.\nreview,Pricing,Historical Pricing Review,Inspect flagged values and see which records need a source check.,../toll_historical_pricing_review_public/site/index.html,Historical quality snapshot. A record may have multiple flags.\naudit,Research,AI Classification Confidence & Audit Explorer,\"Inspect classification decisions, supporting passages and contradictory votes.\",../ai_classification_audit_public/index.html,\"Public CSV sample only. Inspect classification decisions, supporting passages and contradictory votes.\"\nsources,Research,Source Document Explorer,Trace an RFP or requirement to its original solicitation and location.,../source_document_explorer_public/index.html,Public CSV sample only. Trace an RFP or requirement to its original solicitation and location.\nquality,Pricing,Data Quality & Exception Dashboard,Investigate pricing anomalies and gaps in the available evidence.,../data_quality_dashboard_public/index.html,Public CSV sample only. Investigate pricing anomalies and gaps in the available evidence.\nestimate,Pricing,Interactive Pricing Estimator,Build a preliminary cost range from comparable historical prices.,../pricing_estimator_public/index.html,Public CSV sample only. Build a preliminary cost range from comparable historical prices.\nagencies,Research,Agency Intelligence Explorer,\"Compare solicitation coverage, source availability and geographic gaps.\",../agency_intelligence_public/index.html,\"Public CSV sample only. Compare solicitation coverage, source availability and geographic gaps.\"\n";
const slides=[
 ['crossing','U.S. tolling & infrastructure','Toll procurement','intelligence','Research past RFPs, compare bids and turn contract requirements into a plan for your proposal team.','Explore applications','apps'],
 ['interchange','Historical research','Find comparable','projects','Start with a toll project. Compare its scope with past procurements and follow the evidence back to the agency.','Find similar projects','finder'],
 ['truss','Proposal planning','Track every','requirement','Give each clause an owner, record open questions and build a response matrix your team can review.','Analyze requirements','analyzer']
];
let slide=0,items=[],category='All';
const el=(t,c='',v='')=>{const n=document.createElement(t);n.className=c;n.textContent=v;return n};
function svg(id,cls=''){const n=document.createElementNS('http://www.w3.org/2000/svg','svg'),u=document.createElementNS(n.namespaceURI,'use');u.setAttribute('href','#'+id);n.append(u);n.setAttribute('class',cls);n.setAttribute('aria-hidden','true');return n}
const jump=id=>items.find(i=>i.id===id)?.path||'#apps';
function show(index){
 slide=(index+slides.length)%slides.length;
 const [file,topic,title,accent,body,action,target]=slides[slide];
 $('cover').src='assets/'+file+'.webp';$('topic').textContent=topic;
 document.querySelector('h1').replaceChildren(title,el('br'),el('em','',accent));
 $('intro').textContent=body;$('start').querySelector('span').textContent=action;
 $('start').href=jump(target);$('position').textContent='0'+(slide+1);document.querySelector('.track b').style.width=((slide+1)*100/3)+'%'
}
$('prev').onclick=()=>show(slide-1);$('next').onclick=()=>show(slide+1);
function paint(){
 let list=items.filter(x=>(category==='All'||x.category===category)&&$('q').value.toLowerCase().trim().split(/\s+/).every(w=>[x.name,x.category,x.description,x.coverage].join(' ').toLowerCase().includes(w)));
 $('count').textContent=String(list.length).padStart(2,'0');$('zero').hidden=!!list.length;
 $('links').replaceChildren(...list.map(x=>{
   const a=el('a','entry'),g=el('div','glyph'),c=el('div');a.href=x.path;a.dataset.kind=x.category;a.dataset.key=x.id;
   g.append(svg(({audit:'explorer',sources:'analyzer',quality:'pricing',estimate:'award',agencies:'map'})[x.id]||x.id));c.append(el('h3','',x.name),el('p','',x.description));
   if(x.id==='award')c.append(el('span','demo','Fictional sample'));
   a.append(g,c,svg('ne','out'));return a
 }));
 for(const b of $('categories').children)b.setAttribute('aria-pressed',b.textContent===category)
}
function setup(text){
 const {data,errors}=Papa.parse(text.replace(/^\uFEFF/,''),{header:true,skipEmptyLines:'greedy',delimiter:',',transform:v=>v.trim()});
 if(errors.length||data.length!==13||!['explorer','map','bidder','finder','review','award','pricing','analyzer'].every(id=>data.some(x=>x.id===id))||
 data.some(x=>!x.name||!x.description||!x.coverage||!['Research','Bidding','Pricing'].includes(x.category)||!/^\.\.\/(?:[\w-]+\/)+[\w-]+\.html$/i.test(x.path)))throw Error('Check the thirteen directory entries, headers and relative HTML paths in applications.csv.');
 items=data;category='All';$('q').value='';
 $('categories').replaceChildren(...['All','Research','Bidding','Pricing'].map(k=>{const b=el('button','',k);b.onclick=()=>{category=k;paint()};return b}));
 $('quick').replaceChildren(...items.map(x=>{const a=el('a','',x.name);a.href=x.path;a.prepend(svg(({audit:'explorer',sources:'analyzer',quality:'pricing',estimate:'award',agencies:'map'})[x.id]||x.id));return a}));
 $('origins').replaceChildren(...items.map(x=>{const row=el('div');row.append(el('strong','',x.name),el('p','',x.coverage));return row}));
 $('openClause').href=jump('analyzer');$('notice').hidden=true;paint();show(slide)
}
function popup(open){$('launcher').setAttribute('aria-expanded',open);$('menuBox').hidden=!open}
function mobile(open){$('toggle').setAttribute('aria-expanded',open);$('navigation').classList.toggle('open',open);popup(false)}
$('toggle').onclick=()=>mobile(!$('navigation').classList.contains('open'));
$('launcher').onclick=()=>{popup($('menuBox').hidden);if(!$('menuBox').hidden)$('quick').firstChild.focus({preventScroll:true})};
document.addEventListener('click',e=>{if(!e.target.closest('#toggle,#launcher,#menuBox')||e.target.closest('a'))mobile(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('menuBox').hidden){popup(false);$('launcher').focus()}else if($('navigation').classList.contains('open')){mobile(false);$('toggle').focus()}}});
document.querySelectorAll('.info').forEach(b=>b.onclick=()=>{$('notes').showModal();$('notes').scrollTop=0});
$('dismiss').onclick=()=>$('notes').close();
$('notes').onclick=e=>{if(e.target===$('notes')&&e.clientX<$('notes').getBoundingClientRect().left)$('notes').close()};
$('q').oninput=paint;$('reset').onclick=()=>{category='All';$('q').value='';paint();$('q').focus()};
$('choose').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{setup(await f.text());$('notes').close();location.hash='apps';$('feedback').textContent=''}catch(err){$('feedback').textContent=err.message}e.target.value=''};
setup(defaults);
if(location.protocol==='file:')$('local').hidden=false;
else fetch('./applications.csv',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Directory file not found.');return r.text()}).then(setup).catch(e=>{$('notice').hidden=false;$('notice').textContent=e.message+' Showing the original directory.'});
