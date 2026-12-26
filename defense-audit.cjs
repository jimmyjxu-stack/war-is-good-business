// node defense-audit.cjs [--json]
// Staged single-load encounters, not campaign balance. At each cargo tier, compare
// identical formations, seeds and flight phases against different HQ defenses.
// No other deliveries, armed squads, tanks, reinforcements, weather or news.
'use strict';
const assert = require('node:assert/strict');
for (const file of ['engine','sim','tech','traffic','roster']) require('./modern/'+file+'.js');

const cases = [
  [3, 'dome'], [4, 'dome'], [5, 'dome'], [6, 'dome'],
  [7, 'laser'], [8, 'laser'], [9, 'patriot'], [10, 'patriot'],
  [11, 'laser'], [12, 'patriot'], [13, 'laser'], [14, 'patriot'],
  [15, 'laser'], [16, 'patriot']
];
const starts = [[17, 0], [53, 1.3], [86, 3.4], [192, 8.9]];
const soldiers = 120, dt = WG.TUNE.STEP;

function trial(day, side, seed, phase, defense) {
  const s = new WG.Sim(seed), attack = s.k[side], guard = s.k[1-side];
  while (s.day < day) { s.dawn(); s.nextDay(); }
  // Isolate the hardware from the shop. The specialist-only rows are
  // counterfactuals for a load that has yet to trigger the first offer.
  if (defense!=='off') for(const kind of defense.split('+')){
    s.fitDefense(guard,kind);
    assert.equal(guard.base[kind],1);
  }
  assert.equal(guard.ciws.max,guard.base.ciws ? [0,3,4,5,6,6][guard.ciws.level] : 0);
  s.cond = null;
  s.eventT = s.wantT = s.letterT = 90;
  s.purse = 10000;
  s.men.length = 0;
  for (const k of s.k) Object.assign(k, {alive:0,queue:0,acc:0,plague:90,ramT:90,flight:phase});
  const units = [];
  for (let i=0; i<soldiers; i++) {
    const x = (side ? -1 : 1)*(6+(i%12-5.5)*2.5);
    const z = (Math.floor(i/12)-4.5)*2.5-1;
    units.push(Object.assign(s.spawn(guard.i), {x,z,px:x,pz:z,lane:z,born:1,spd:0}));
  }
  s.drain();
  const load = s.item(3), cost = s.cost(3);
  assert.equal(load.day, day);
  s.deliver({side,good:3,load,cost,price:s.price(side,3)});
  assert.equal(attack.powder,load.n);
  const events = [];
  for (let tick=0; tick<20/dt; tick++) {
    s.step(dt);
    for (const e of s.drain()) {
      if (day === 14 && attack.hardware.quad.cloaked) {
        assert(!['sam','flak'].includes(e.type),'Cloaked quad was targeted');
      }
      events.push(e);
    }
  }
  const count = type => events.filter(e=>e.type===type).length;
  const shots = events.filter(e=>e.type==='shot');
  const bursts = events.filter(e=>e.type==='burst' && e.air);
  const intercepts = events.filter(e=>e.type==='intercept');
  const fired = shots.length+bursts.length;
  const losses = units.filter(u=>u.dead).length;
  const damage = units.reduce((total,u)=>total+WG.TUNE.HP-Math.max(0,u.hp),0);
  assert(fired>0 && fired<=load.n);
  assert.equal(losses,s.stats.dead);
  assert.equal(losses,count('die'));
  assert.equal(intercepts.length,s.stats.intercepts);
  assert.equal(s.shots.length,0);
  assert.equal(attack.powder,0);
  assert.equal(s.wreckage.length,0);
  assert(!events.some(e=>e.type==='ram'||e.type==='flak'&&!e.aa));
  for (const shot of shots) {
    const terminal = events.filter(e=>e.uid===shot.uid && ['intercept','droneLost','boom'].includes(e.type));
    assert.equal(terminal.length,1,'Projectile did not resolve exactly once');
  }
  assert.equal(fired,count('boom')+count('droneLost')+intercepts.length);
  assert.equal(count('crash'),s.stats.airLosses);
  if (defense === 'off') {
    assert.equal(s.stats.airLosses+intercepts.length+count('flak')+count('sam')+count('flare'),0);
  }
  if (day===16) {
    assert.equal(s.stats.airLosses,Number(!!guard.base.patriot));
    assert.equal(count('flare'),guard.base.patriot?2:0);
  }
  const spent=WG.DEFENSES.reduce((total,{id})=>{
    const {ammo,capacity}=s.defenseAmmo(guard.i,id);
    return total+capacity-ammo;
  },0);
  assert.equal(spent,intercepts.length+count('flak')+count('flare')+count('sam'));
  return {
    day, side, seed, phase, defense, load:load.name, cost, magazine:guard.ciws.max,spent,
    payload:load.n, fired, bursts:bursts.length, intercepted:intercepts.length,
    dome:intercepts.filter(e=>e.defense==='dome').length, laser:intercepts.filter(e=>e.defense==='laser').length,
    flak:count('flak'), flares:count('flare'), missiles:count('sam')+count('flare'),
    impacts:count('boom'), expired:count('droneLost'), unused:load.n-fired,
    aircraftLost:s.stats.airLosses, infantryLost:losses, damage:Math.round(damage),
    groundHardwareLost:events.filter(e=>e.type==='unitdown'&&e.side===guard.i&&!e.air).length
  };
}

function audit() {
  const trials = [], summary = [];
  for (const [day,system] of cases) {
    for (const defense of ['off','ciws',system,'ciws+'+system]) {
      const runs = [];
      for (const side of [0,1]) for (const [seed,phase] of starts) {
        try { runs.push(trial(day,side,seed,phase,defense)); }
        catch (error) {
          console.error({day,side,seed,phase,defense});
          throw error;
        }
      }
      trials.push(...runs);
      const {load,cost,magazine} = runs[0];
      const sum = key => runs.reduce((v,r)=>v+r[key],0);
      summary.push({
        day,load,defense,cost:WG.fmt(cost),magazine,
        fired:sum('fired'),spent:sum('spent'),stopped:sum('intercepted'),flak:sum('flak'),SAM:sum('missiles'),
        impacts:sum('impacts'),planes:sum('aircraftLost'),lost:sum('infantryLost'),
        meanLoss:sum('infantryLost')/runs.length,meanDamage:Math.round(sum('damage')/runs.length)
      });
    }
  }
  return {starts,soldiers,summary,trials};
}

module.exports = {trial,audit};
if (require.main === module) {
  const report = audit();
  if (process.argv.includes('--json')) console.log(JSON.stringify(report));
  else {
    console.log('Staged, one load vs '+soldiers+' stationary infantry. Each row totals '+(2*starts.length)+' runs across both sides.');
    console.log('Off means no defense. Named systems are fitted with full reserves for this comparison. Spent counts all defensive rounds.');
    console.log('Stopped counts intercepted projectiles. SAM includes flares. Planes counts aircraft destroyed. Lost counts infantry killed.');
    console.table(report.summary);
  }
}
