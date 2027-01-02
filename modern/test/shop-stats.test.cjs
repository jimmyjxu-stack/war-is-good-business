'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
for (const file of ['engine','sim','tech','meta','company','medals','campaign','deals','intro','traffic','roster']) require('../'+file+'.js');

test('shop receipts retain the correct day even if Continue is pressed before the next frame', () => {
  const records = [];
  const noop = () => {};
  const ui = {init:noop,settings:noop,title:noop,hide:noop,news:noop,dawn:noop,talk:noop,task:noop,medal:noop,ticker:{clear:noop}};
  const world = {
    ...WG, UI:ui, Audio:{event:noop,play:noop,setMuted:noop},
    Renderer:class {q = {}; setTier(){} reset(){} event(){}},
    RiftGame:class {saved(){return null}},
    stats:{event:(type,day,info)=>records.push([type,day,info.id || info.kind,info.restock])}
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../controller.js'),'utf8'), {
    WG:world, URLSearchParams, location:{search:'?seed=34'}, addEventListener:noop,
    document:{body:{},getElementById:()=>({addEventListener:noop}),addEventListener:noop},
    Octant:{...Octant,gestures:noop,frames:noop,store:()=>({get:(key,fallback)=>fallback,set:noop})}
  });
  const game = world.game, s = game.sim;
  game.mode = 'play';
  s.day = 3;
  s.purse = 4000;
  s.k[0].threats.dome = true;
  s.dawn();
  s.offers = [{id:'axle'}];
  ui.act.buy('axle');
  ui.act.buy('axle'); // Already sold
  ui.act.sellBase(0,'dome');
  ui.act.sellBase(0,'dome'); // Already full
  ui.act.order('emp');
  ui.act.order('nuke'); // Only the final selection is paid for
  ui.act.next();
  for (const event of s.drain()) game.process(event);
  s.k[0].defense.dome.ammo--;
  s.dawn();
  ui.act.refill();
  ui.act.next();
  for (const event of s.drain()) game.process(event);
  assert.deepEqual(records.filter(([type])=>['buy','baseSale','operation'].includes(type)), [
    ['buy',3,'axle',undefined], ['baseSale',3,'dome',false],
    ['operation',4,'nuke',undefined], ['baseSale',4,'dome',true]
  ]);
});
