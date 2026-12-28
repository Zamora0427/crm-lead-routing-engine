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

  // Recompute from a snapshot. The ledger stores one outcome for each unique event.
  function route(batch, {away = [], limit, strategy = 'rotate'} = {}) {
    const load = Object.fromEntries(people.map(p => [p.id,0]));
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
      const team = people.filter(p => p.region === region);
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
  return {people,events,route};
})();
if (typeof module !== 'undefined') module.exports = Routing;
