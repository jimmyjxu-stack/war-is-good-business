// Medals: standing goals with three grades each. Every goal counts all the
// time, in every campaign, so nobody has to pick or swap one.
((game) => {
  'use strict';
  const REWARD = Object.freeze([2, 4, 8]), GRADES = Object.freeze(['Bronze', 'Silver', 'Gold']);
  // best: the highest value reached in one campaign. Otherwise a lifetime total.
  const LIST = Object.freeze([
    {id:'sunrise', name:'Another sunrise', goals:[2,7,16], best:true, text:n => 'Complete ' + n + ' days in one campaign'},
    {id:'freight', name:'Freight forward', goals:[30,250,1200], text:n => 'Deliver ' + n + ' loads'},
    {id:'bothsides', name:'Equal opportunity', goals:[6,25,80], best:true, text:n => 'Deliver ' + n + ' loads to each army in one campaign'},
    {id:'profit', name:'Good quarter', goals:[500,5000,40000], best:true, money:true, text:n => 'Make ' + game.fmt(n) + ' profit in one campaign'},
    {id:'priority', name:'The customer is always right', goals:[5,40,160], text:n => 'Fill ' + n + ' priority orders'},
    {id:'underdog', name:'Friend of the underdog', goals:[12,90,400], text:n => 'Deliver ' + n + ' loads to an army that is losing'},
    {id:'balance', name:'Perfectly balanced', goals:[1,8,30], text:n => 'End ' + n + ' day' + (n === 1 ? '' : 's') + ' with the front near the middle'},
    {id:'shield', name:'Both ends of the missile', goals:[2,16,70], text:n => 'Install ' + n + ' defenses or towers'},
    {id:'intercept', name:'Return to sender', goals:[25,300,1500], text:n => 'Your defenses intercept ' + n + ' rounds'},
    {id:'deepfake', name:'Not a real general', goals:[2,12,45], text:n => 'Use ' + n + ' deepfake orders'},
    {id:'radio', name:'Good listener', goals:[4,30,120], text:n => 'Accept ' + n + ' radio calls'},
    {id:'boardroom', name:'Signed in pencil', goals:[2,15,60], text:n => 'Answer ' + n + ' boardroom offers, yes or no'},
    {id:'rescue', name:'Saved by the invoice', goals:[1,4,12], text:n => 'End the day after an HQ went to emergency reserves' + (n === 1 ? '' : ', ' + n + ' times')},
    {id:'abroad', name:'Frequent flyer', goals:[2,8,20], text:n => 'Complete day 3 in ' + n + ' different pairings of scenario and battlefield'}
  ].map(Object.freeze));
  const byId = id => LIST.find(m => m.id === id);
  const num = v => Number.isFinite(v) ? Math.max(0, v) : 0;

  function create(store) {
    const read = () => {
      const s = store.get('medals', null) || {}, state = {value:{}, grade:{}, places:[]};
      for (const m of LIST) {
        state.value[m.id] = num(s.value?.[m.id]);
        state.grade[m.id] = Math.min(3, Math.floor(num(s.grade?.[m.id])));
      }
      if (Array.isArray(s.places)) state.places = s.places.filter(p => typeof p === 'string').slice(0, 64);
      return state;
    };
    let state = read(), run = null, won = [];
    const save = () => store.set('medals', state);
    // Raise a value and award any grade it passes. Values never go down.
    function raise(id, value) {
      const m = byId(id);
      if (value <= state.value[id]) return;
      state.value[id] = value;
      while (state.grade[id] < 3 && value >= m.goals[state.grade[id]]) {
        const grade = state.grade[id]++;
        won.push({id, name:m.name, grade, label:GRADES[grade], reward:REWARD[grade], text:m.text(m.goals[grade])});
      }
    }
    const add = (id, n = 1) => raise(id, state.value[id] + n);
    const api = {
      LIST, GRADES, REWARD,
      // Progress toward the next grade of each medal.
      all:() => LIST.map(m => {
        const grade = state.grade[m.id], goal = m.goals[Math.min(grade, 2)], value = Math.min(state.value[m.id], goal);
        return {id:m.id, name:m.name, grade, goal, value, done:grade === 3, money:!!m.money, best:!!m.best,
          text:m.text(goal), reward:REWARD[Math.min(grade, 2)], share:goal ? value / goal : 0};
      }),
      // The open medals closest to their next grade. Lower grades win a tie.
      nearest:(n = 3) => api.all().filter(m => !m.done).sort((a, b) => b.share - a.share || a.grade - b.grade).slice(0, n),
      earned:() => LIST.reduce((n, m) => n + state.grade[m.id], 0),
      total:LIST.length * 3,
      begin(sim, place) {
        state = read();
        won = [];
        run = {cause:sim.cause.id, theater:place || 'river', rescued:false, each:[0, 0]};
      },
      // Called with every event of the player's own campaign. Returns grades won now.
      track(event, sim) {
        if (!run) return [];
        won = [];
        switch (event.type) {
          case 'sale':
            add('freight');
            run.each[event.side]++;
            raise('bothsides', Math.min(...run.each));
            if (event.wanted) add('priority');
            if (event.boost > 1) add('underdog');
            raise('profit', sim.profit);
            break;
          case 'baseSale':
            if (!event.restock) add('shield');
            raise('profit', sim.profit);
            break;
          case 'intercept': add('intercept'); break;
          case 'retreat': add('deepfake'); break;
          case 'answered': if (event.i === 0) add('radio'); break;
          case 'deal': add('boardroom'); break;
          case 'reprieve': run.rescued = true; break;
          case 'dawn':
            raise('sunrise', sim.day);
            if (Math.abs(sim.lead) < .2) add('balance');
            if (run.rescued) { run.rescued = false; add('rescue'); }
            if (sim.day === 3) {
              const place = run.cause + '@' + run.theater;
              if (!state.places.includes(place)) state.places.push(place);
              raise('abroad', state.places.length);
            }
            break;
          default: return [];
        }
        // Saving on every interceptor shot would write to storage many times a second.
        if (won.length || event.type === 'dawn') save();
        return won;
      },
      // Keep partial progress when a campaign ends or the page closes.
      save() { if (run) save(); },
      end() { if (run) save(); run = null; }
    };
    return api;
  }
  game.Medals = {create, LIST, GRADES, REWARD};
})((globalThis.WG = globalThis.WG || {}));
