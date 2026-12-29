'use strict';

const get = id => document.getElementById(id);
const controls = ['strategy','limit','away','owner'];
let selected = 3;
const extra = [];
let ledger;
get('team').innerHTML = Routing.people.map(p=>`
  <div class="rep">
    <strong>${p.id}</strong>
    <label>Territory<select id="area-${p.id}" aria-label="${p.id} territory"><option>West</option><option>East</option></select></label>
    <label>Limit<select id="cap-${p.id}" aria-label="${p.id} capacity">${[1,2,3,4,5,6,7,8,9].map(n=>'<option>'+n+'</option>').join('')}</select></label>
    <label class="off"><input type="checkbox" id="off-${p.id}" aria-label="${p.id} unavailable"> Away</label>
  </div>`).join('');
for (const p of Routing.people) get('requested').add(new Option(p.id,p.id));
function defaults(){
  for (const p of Routing.people) {
    get('area-'+p.id).value=p.region;
    get('cap-'+p.id).value=p.limit;
    get('off-'+p.id).checked=false;
  }
}
defaults();

function render() {
  const input = Routing.events.map((event,i)=> i ? event : {...event,owner:get('owner').value || undefined});
  // A repeated delivery must carry the same payload as its original.
  input[input.length-1] = {...input[0]};
  input.push(...extra);
  const options = {
    strategy: get('strategy').value, limit: Number(get('limit').value) || undefined,
    away: Routing.people.filter(p=>get('off-'+p.id).checked).map(p=>p.id),
    roster: Routing.people.map(({id})=>({id,region:get('area-'+id).value,limit:Number(get('cap-'+id).value)}))
  };
  for (const p of options.roster) get('cap-'+p.id).disabled=!!options.limit;
  get('limitNote').textContent=options.limit ? 'Select Team limits above to edit individual capacities.' :
    'Individual limits apply to new assignments. Duplicates keep the recorded owner.';
  get('undo').disabled=extra.length===0;
  get('add').disabled=extra.length>=50;
  const {rows,load} = Routing.route(input,options);
  ledger = Routing.exportLedger(input,options);
  get('totals').textContent = `${rows.filter(x=>x.state==='Assigned').length} assigned / ${rows.length} events`;
  get('ledger').innerHTML = rows.map((x,i) => `
    <button class="row" data-index="${i}" aria-current="${i===selected}">
      <span class="mono">${x.id}</span><span>${x.email}</span>
      <span class="${x.state==='Assigned'?'good':x.state==='Review'?'warn':'gold'}">${x.state==='Assigned'?'→ '+x.agent:x.state}</span>
    </button>`).join('');
  const item = rows[selected];
  get('notice').textContent=extra.length ? item.id+' · '+item.state+' · '+(item.agent || item.reason)+
    (extra.length===50?' · Limit reached. Undo or reset.':'') : 'Repeat a number to test replay or conflicting data.';
  get('detail').innerHTML = `
    <div class="entry"><h2>Routing decision</h2><span class="mono gold">${item.id} · ${item.region}</span></div>
    <p class="space">${item.email}</p>
    <ol>${item.trace.concat(item.reason).map(step=>`<li>${step}</li>`).join('')}</ol>
    <div class="entry"><b>${item.state}</b><strong class="good">${item.agent ? 'Owner · '+item.agent : 'No new assignment'}</strong></div>`;
  get('reps').innerHTML = options.roster.map(p=>{
    const max=options.limit ?? p.limit;
    const label = options.away.includes(p.id)?'Away':load[p.id]+' / '+max;
    return `<div><div class="entry"><span>${p.id} <small>${p.region}</small></span><span class="mono">${label}</span></div>
      <div class="track"><i style="width:${100*load[p.id]/max}%"></i></div></div>`;
  }).join('');
}
get('ledger').onclick = e=>{
  const button = e.target.closest('button');
  if(!button) return;
  selected = Number(button.dataset.index);
  render();
  get('ledger').children[selected].focus({preventScroll:true});
  if (matchMedia('(max-width:800px)').matches) get('detail').scrollIntoView({block:'start'});
};
for(const name of controls) get(name).onchange=()=>{
  if(name==='owner')selected=0;
  if(name==='away')get('off-Ivy').checked=get('away').checked;
  render();
};
get('team').onchange=()=>{
  get('away').checked=get('off-Ivy').checked;
  render();
};
get('sample').onsubmit=e=>{
  e.preventDefault();
  if(extra.length>=50)return;
  const number=get('number').valueAsNumber;
  extra.push(Routing.sample({number,contact:get('contact').value,region:get('region').value,
    consent:get('consent').checked,owner:get('requested').value || undefined}));
  selected=Routing.events.length+extra.length-1;
  get('number').value=Math.min(number+1,99);
  render();
};
get('undo').onclick=()=>{
  extra.pop();
  selected=extra.length?Routing.events.length+extra.length-1:3;
  render();
};
get('download').onclick=()=>{
  const file=new Blob([JSON.stringify(ledger,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(file);
  a.download='fictional-routing-ledger.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
get('reset').onclick=()=>{
  extra.length=0;
  get('sample').reset();
  defaults();
  for (const name of controls) get(name).selectedIndex=0;
  get('away').checked=false;
  selected=3;
  render();
};
render();
