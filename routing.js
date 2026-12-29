'use strict';

// Synthetic demonstration. Each event has a stable identifier from a fictional form.
const Routing = (() => {
  const regions = ['West', 'East'];
  const people = [
    { id: 'Ivy', region: 'West', limit: 2 },
    { id: 'Luca', region: 'West', limit: 2 },
    { id: 'Rae', region: 'East', limit: 1 },
    { id: 'Finn', region: 'East', limit: 2 }
  ];
  const events = [
    ['Q01','june','West',true], ['Q02','mira','East',true],
    ['Q03','alex','West',true], ['Q04',' JUNE ','East',true],
    ['Q05','sol','East',false], ['Q06','bad@@','West',true],
    ['Q07','ty','North',true], ['Q08','ray','West',true,'Finn'],
    ['Q09','kira','West',true], ['Q10','pax','West',true],
    ['Q11','remi','West',true], ['Q01','june','West',true]
  ].map(([id,name,region,consent,owner]) => ({
    id, email: name.includes('@') ? name : name.trim() + '@example.invalid',
    region, consent, owner
  }));

  function sample({number, contact, region, consent, owner}) {
    if (!Number.isInteger(number) || number < 12 || number > 99 ||
        !['june','mira','sample1','sample2','sample3','sample4'].includes(contact) ||
        ![...regions,'North'].includes(region) || typeof consent !== 'boolean' ||
        (owner !== undefined && !people.some(p=>p.id===owner))) {
      throw new Error('Choose a listed sample and event number from 12 to 99.');
    }
    return {id:'Q'+number, email:contact+'@example.invalid',region,consent,owner};
  }

  // Recompute from a snapshot. The ledger stores one outcome per delivery.
  function route(batch, {away = [], limit, strategy = 'rotate', roster = people} = {}) {
    if (!Array.isArray(roster) || roster.length !== people.length ||
        roster.some((p,i)=>p.id!==people[i].id || !regions.includes(p.region) ||
          !Number.isInteger(p.limit) || p.limit<1 || p.limit>9)) throw new Error('Invalid roster');
    const load = Object.fromEntries(roster.map(p => [p.id,0]));
    const cursor = {West:0, East:0};
    const contacts = new Map(), seen = new Map();
    const rows = batch.map(event => {
      const {id,region,owner,consent} = event;
      const email = String(event.email ?? '').trim().toLowerCase();
      const trace = [];
      const finish = (state,reason,agent = null) => ({id,region,email,state,reason,agent,trace});
      if (typeof id !== 'string' || !id.trim()) return finish('Rejected','Missing event ID');
      const fingerprint = JSON.stringify([email,region,owner,consent]);
      if (seen.has(id)) return seen.get(id) === fingerprint
        ? finish('Replay','Same event already processed')
        : finish('Review','Event ID reused with changed data');
      seen.set(id,fingerprint);
      trace.push('New event ID');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return finish('Rejected','Invalid address');
      trace.push('Address format accepted');
      if (consent !== true) return finish('Held','No permission to follow up');
      trace.push('Permission present');
      if (contacts.has(email)) {
        return finish('Duplicate','Preserve existing record · no new assignment',contacts.get(email));
      }
      trace.push('No existing contact');
      if (!regions.includes(region)) return finish('Review','No territory match');
      const team = roster.filter(p => p.region === region);
      const available = p => !away.includes(p.id) && load[p.id] < (limit ?? p.limit);
      trace.push(region + ' territory');
      let selected;
      if (owner) {
        selected = team.find(p => p.id === owner);
        if (!selected || !available(selected)) return finish('Review','Named owner unavailable or outside territory');
        trace.push('Honor named owner');
      } else {
        const order = team.slice(cursor[region]).concat(team.slice(0,cursor[region])).filter(available);
        if (!order.length) return finish('Review','No capacity in territory');
        if (strategy === 'least') order.sort((a,b) => load[a.id] - load[b.id]);
        selected = order[0];
        cursor[region] = (team.indexOf(selected)+1) % team.length;
        trace.push(strategy === 'least' ? 'Lowest open load' : 'Next available rep');
      }
      contacts.set(email,selected.id);
      load[selected.id]++;
      return finish('Assigned','One owner recorded',selected.id);
    });
    return {rows,load};
  }
  // Explicit allowlist. Never export contact fields, input text, reasons or traces.
  function exportLedger(batch,options) {
    const ids = new Map();
    const rep = name => people.some(p=>p.id===name) ? name : null;
    return route(batch,options).rows.map((row,i)=>{
      if (!ids.has(row.email)) ids.set(row.email, 'C'+(ids.size+1));
      return {
        delivery:i+1, event:/^Q[0-9]{2}$/.test(row.id)?row.id:null, contact:ids.get(row.email),
        region:[...regions,'North'].includes(row.region)?row.region:null,
        consent:batch[i].consent===true, requested:rep(batch[i].owner),
        outcome:row.state, assigned:rep(row.agent)
      };
    });
  }
  return {people,events,route,sample,exportLedger};
})();
if (typeof module !== 'undefined') module.exports = Routing;
