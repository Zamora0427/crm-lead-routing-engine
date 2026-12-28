'use strict';

const get = id => document.getElementById(id);
const controls = ['strategy','limit','away','owner'];
let selected = 3;

function render() {
  const input = Routing.events.map((event,i)=> i ? event : {...event,owner:get('owner').value || undefined});
  // A repeated delivery must carry the same payload as its original.
  input[input.length-1] = {...input[0]};
  const options = {
    strategy: get('strategy').value, limit: Number(get('limit').value) || undefined,
    away: get('away').checked ? ['Ivy'] : []
  };
  const {rows,load} = Routing.route(input,options);
  get('totals').textContent = `${rows.filter(x=>x.state==='Assigned').length} assigned / ${rows.length} events`;
  get('ledger').innerHTML = rows.map((x,i) => `
    <button class="row" data-index="${i}" aria-current="${i===selected}">
      <span class="mono">${x.id}</span><span>${x.email}</span>
      <span class="${x.state==='Assigned'?'good':x.state==='Review'?'warn':'gold'}">${x.state==='Assigned'?'→ '+x.agent:x.state}</span>
    </button>`).join('');
  const item = rows[selected];
  get('detail').innerHTML = `
    <div class="entry"><h2>Routing decision</h2><span class="mono gold">${item.id} · ${item.region}</span></div>
    <p class="space">${item.email}</p>
    <ol>${item.trace.concat(item.reason).map(step=>`<li>${step}</li>`).join('')}</ol>
    <div class="entry"><b>${item.state}</b><strong class="good">${item.agent ? 'Owner · '+item.agent : 'No new assignment'}</strong></div>`;
  get('reps').innerHTML = Routing.people.map(p=>{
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
for(const name of controls) get(name).onchange=()=>{if(name==='owner')selected=0;render();};
get('reset').onclick=()=>{
  for (const name of controls) get(name).selectedIndex=0;
  get('away').checked=false;
  selected=3;
  render();
};
render();
