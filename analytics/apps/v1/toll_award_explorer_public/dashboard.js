'use strict';
const $=id=>document.getElementById(id), money=n=>n==null?'—':n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}),
compact=n=>n>=1e6?'$'+(n/1e6).toFixed(2)+'M':money(n),
text=(id,value)=>$(id).textContent=value,
el=(tag,value)=>{const a=document.createElement(tag);a.textContent=value;return a};
const fields='id,year,state,authority,scope,lanes,award_usd,vendor,bidders,review_note'.split(',');
function parseCSV(input){
 const rows=[], ids=new Set();let quoted=false,field='',row=[];
 for(let i=0;i<=input.length;i++){
  const c=input[i]??'\n';
  if(c==='"'){
   if(quoted&&input[i+1]==='"'){field+='"';i++}else quoted=!quoted;
  }else if(!quoted&&(c===','||c==='\r'||c==='\n')){
   row.push(field.trim());field='';
   if(c!==','){if(row.some(Boolean))rows.push(row);row=[]}
  }else field+=c
 }
 if(quoted||rows.length<2||rows[0].join(',')!==fields.join(','))throw Error('Use the sample CSV header and at least one complete data row.');
 return rows.slice(1).map((cells,i)=>{
  const a=Object.fromEntries(fields.map((f,j)=>[f,cells[j]]));
  if(cells.length!==10||cells.slice(0,9).some(v=>!v)||ids.has(a.id)||!/^\d{4}$/.test(a.year)||! /^[A-Z]{2}$/.test(a.state)||![a.lanes,a.bidders].every(v=>/^\d+$/.test(v)&&Number.isSafeInteger(+v)&&+v>0)||! /^-?\d+(\.\d{1,2})?$/.test(a.award_usd)||Math.abs(+a.award_usd)>1e14)throw Error('Check row '+(i+2)+' for missing or invalid data or a duplicate ID.');
  ids.add(a.id);a.lanes=+a.lanes;a.award_usd=+a.award_usd;a.bidders=+a.bidders;
  if(!a.review_note&&(a.award_usd<=0||a.award_usd>=1e10))a.review_note='Check amount before comparison.';
  a.unit=a.award_usd/a.lanes;return a
 })
}
function quant(values,p=.5){
 const v=values.slice().sort((a,b)=>a-b);if(!v.length)return null;
 const pos=(v.length-1)*p,k=Math.floor(pos);
 return v[k]+(v[Math.ceil(pos)]-v[k])*(pos-k)
}
let all=[],good=[],held=[],active,mode='unit',tab='awards',csvRows=[],selectedRates=[],sourceName='';
const filters=['scope','state','year'];
function install(raw,name){
 const data=parseCSV(raw);
 all=data;sourceName=name;
 for(const f of filters){
  const menu=$(f);menu.replaceChildren();
  if(f!=='scope')menu.add(new Option(f==='state'?'All states':'All years',''));
  const options=[...new Set(all.map(a=>a[f]))];if(f==='state')options.sort();if(f==='year')options.sort().reverse();
  options.forEach(v=>menu.add(new Option(v,v)))
 }
 $('app').hidden=false;$('error').hidden=true;
 text('source',name+'  ·  '+all.length+' rows across all scopes. Local files stay in your browser.');
 reset()
}
function reset(){
 filters.forEach(f=>$(f).selectedIndex=0);$('lanes').value=12;mode='unit';tab='awards';update()
}
function update(){
 const filtered=all.filter(a=>filters.every(f=>!$(f).value||$(f).value===a[f])).sort((a,b)=>b.year-a.year||a.id.localeCompare(b.id));
 good=filtered.filter(a=>!a.review_note);held=filtered.filter(a=>a.review_note);
 active=good[0];selectedRates=good.map(a=>a.unit);
 text('count',good.length);text('coverage',held.length+' excluded for review');
 text('sum',good.length?compact(good.reduce((s,a)=>s+a.award_usd,0)):'—');
 text('median',money(quant(selectedRates)));text('bids',quant(good.map(a=>a.bidders))??'—');
 text('vendors',new Set(good.map(a=>a.vendor)).size+' winning vendors');
 estimate();plot();table()
}
function estimate(){
 const n=+$('lanes').value; text('qty',n);
 const e=$('estimate');e.replaceChildren();
 if(good.length<3){e.textContent='Select at least three comparable awards for an estimate.';text('method','Try widening the state or year filter.');return}
 const rates=selectedRates;
 e.append('At the median rate',el('strong',compact(quant(rates)*n)),'Middle 50% of scaled costs',el('b',compact(quant(rates,.25)*n)+' – '+compact(quant(rates,.75)*n)));
 const sizes=good.map(a=>a.lanes);
 text('method',money(quant(rates))+' per lane × '+n+' lanes. Based on '+good.length+' sample awards. '+(n<Math.min(...sizes)||n>Math.max(...sizes)?'Outside the observed lane range. ':'')+'Assumes a constant rate per lane. Illustrative only.')
}
function selectRow(row){active=row;plot();table()}
function plot(){
 for(const id of ['unit','total'])$(id).setAttribute('aria-pressed',id===mode);
 const chart=$('chart');chart.replaceChildren();$('focus').replaceChildren();$('hint').hidden=!good.length;
 if(!good.length){chart.textContent='No comparable awards. Adjust the filters or see Review.';$('focus').hidden=true;return}
 $('focus').hidden=false;
 const val=a=>mode==='unit'?a.unit:a.award_usd;
 const w=Math.max(285,chart.clientWidth),h=225,left=75,end=w-23;
 const years=[...new Set(good.map(a=>a.year))].sort();
 const vals=good.map(val),lo=Math.min(...vals),hi=Math.max(...vals),pad=(hi-lo)*.16||hi*.15;
 const bottom=Math.max(0,lo-pad),top=hi+pad;
 const y=v=>186-(v-bottom)/(top-bottom)*162,step=(end-left)/years.length;
 const label=n=>n>=1e6?'$'+(n/1e6).toFixed(2)+'M':n>=1000?'$'+Math.round(n/1000)+'k':money(n);
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" aria-label="Award prices by year">';
 for(let i=0;i<=4;i++){
  const v=bottom+(top-bottom)*i/4,yy=y(v);
  svg+='<path d="M'+left+' '+yy+'H'+end+'" stroke="#dce6ec"/><text x="'+(left-9)+'" y="'+(yy+5)+'" fill="#52697a" text-anchor="end">'+label(v)+'</text>'
 }
 const mid=y(quant(vals));
 svg+='<path d="M'+left+' '+mid+'H'+end+'" stroke="#087669" stroke-width="1.5" stroke-dasharray="5 4"/>';
 years.forEach((year,i)=>{
  const x=left+step*(i+.5),subset=good.filter(a=>a.year===year);
  if(i%Math.max(1,Math.ceil(40/step))===0)svg+='<text x="'+x+'" y="213" fill="#52697a" text-anchor="middle">'+year+'</text>';
  subset.forEach((a,j)=>{
   const offset=(j-(subset.length-1)/2)*Math.min(23,step*.8/subset.length);
   svg+='<circle class="point'+(a===active?' chosen':'')+'" tabindex="0" role="button" data-i="'+good.indexOf(a)+'" cx="'+(x+offset)+'" cy="'+y(val(a))+'" r="'+(a===active?9:7)+'"/>'
  })
 });
 chart.innerHTML=svg+'</svg>';
 for(const p of chart.querySelectorAll('circle')){
  const a=good[+p.dataset.i];const desc=a.id+' · '+a.authority+' · '+money(val(a));
  p.setAttribute('aria-label',desc);const title=document.createElementNS('http://www.w3.org/2000/svg','title');title.textContent=desc;p.append(title);
  p.onclick=()=>selectRow(a);p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectRow(a);chart.querySelector('[data-i="'+good.indexOf(a)+'"]').focus()}}
 }
 text('hint','Dashed line = median '+money(quant(vals))+'. Select a point for details.');
 const delta=(active.unit/quant(selectedRates)-1)*100;
 $('focus').append(el('b',active.authority+' · '+active.state+' · '+active.year+' · '+active.id),active.vendor+' won '+money(active.award_usd)+' for '+active.lanes+' lanes with '+active.bidders+' bids received. '+money(active.unit)+' per lane, '+(Math.abs(delta)<.05?'at the median.':Math.abs(delta).toFixed(1)+'% '+(delta>0?'above':'below')+' the median rate.'))
}
function table(){
 ['awards','winners','review'].forEach(id=>$(id).setAttribute('aria-pressed',id===tab));
 text('awards','Awards ('+good.length+')');text('review','Review ('+held.length+')');
 const head=$('columns'),body=$('records');head.replaceChildren();body.replaceChildren();
 const vendor=tab==='winners',review=tab==='review';
 const headers=vendor?['Vendor','Wins','Share of wins','Award value','Median / lane']:['Award','Authority','State','Year','Lanes','Award value','Per lane','Vendor','Bids'];
 if(review)headers.push('Reason excluded');
 text('caption',review?'These rows are excluded from the calculations.':vendor?'Ranked by wins within your filters. Share is based on award count.':'Select an award to compare its cost per lane with the median.');
 const numeric=vendor?[1,2,3,4]:[3,4,5,6,8];
 const tr=el('tr','');headers.forEach((h,i)=>{const cell=el('th',h);if(numeric.includes(i))cell.className='num';tr.append(cell)});head.append(tr);
 const data=review?held:good;csvRows=[fields,...data.map(a=>fields.map(f=>a[f]))];
 function add(values,a){
  const r=el('tr','');
  if(a){r.dataset.row='yes';if(a===active)r.className='selected';r.onclick=()=>{selectRow(a);$('focus').scrollIntoView({block:'center'})}}
  values.forEach((val,i)=>{const c=el('td','');if(numeric.includes(i))c.className='num';if(a&&i===0)c.append(el('button',val));else c.textContent=val;r.append(c)});body.append(r)
 }
 if(vendor){
  csvRows=[['vendor','wins','share_pct','award_usd','median_usd_per_lane']];
  const groups=new Map();good.forEach(a=>{if(!groups.has(a.vendor))groups.set(a.vendor,[]);groups.get(a.vendor).push(a)});
  for(const [name,list] of [...groups].sort((a,b)=>b[1].length-a[1].length)){
   const n=list.length,pct=(100*n/good.length).toFixed(1),sum=list.reduce((s,a)=>s+a.award_usd,0),med=quant(list.map(a=>a.unit));
   add([name,n,pct+'%',money(sum),money(med)]);csvRows.push([name,n,pct,sum.toFixed(2),med.toFixed(2)])
  }
 }else data.forEach(a=>add([a.id,a.authority,a.state,a.year,a.lanes,money(a.award_usd),review?'—':money(a.unit),a.vendor,a.bidders,...(review?[a.review_note]:[])],review?null:a));
 if(!body.children.length){let r=el('tr',''),cell=el('td','No matching records.');cell.colSpan=headers.length;r.append(cell);body.append(r)}
 $('export').disabled=csvRows.length===1
}
function warn(e){$('error').hidden=false;text('error',e.message+' Use Open local CSV below to select a file.'+(all.length?' The previous dataset is still displayed.':''))}
function exportView(){
 const quote=v=>{let s=String(v);if(typeof v==='string'&&/^[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 const a=el('a','');a.href=URL.createObjectURL(new Blob([csvRows.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='toll-'+tab+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
for(const id of filters)$(id).onchange=update;
for(const id of ['unit','total'])$(id).onclick=()=>{mode=id;plot()};
for(const id of ['awards','winners','review'])$(id).onclick=()=>{tab=id;table()};
$('lanes').oninput=estimate;$('reset').onclick=reset;$('print').onclick=()=>window.print();$('export').onclick=exportView;
$('upload').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>1000000)throw Error('Choose a CSV under 1 MB.');install(await f.text(),f.name)}catch(err){warn(err)}e.target.value=''};
window.addEventListener('resize',()=>{if(all.length)plot()});
document.fonts.ready.then(()=>{if(all.length)plot()});
async function start(){
 try{
  if(window.sampleText!==undefined){install(window.sampleText,'Embedded sample');return}
  if(location.protocol==='file:'){text('source','Open sample.csv above to view the dashboard offline.');return}
  const response=await fetch('./sample.csv',{cache:'no-cache'});
  if(!response.ok)throw Error('Could not load sample.csv.');
  if(!all.length)install(await response.text(),'sample.csv')
 }catch(e){warn(e)}
}
start()
