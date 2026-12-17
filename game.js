'use strict';

/* ================= 定义 ================= */
const SAVE_KEY = 'frostEraSaveV1';
const RES = {
  food: { icon: '🍖', name: '食物' },
  wood: { icon: '🌲', name: '木材' },
  coal: { icon: '⚫', name: '煤炭' },
  iron: { icon: '⚙️', name: '铁矿' },
};
const SLOT_UNLOCK = [1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5];
const BUILDINGS = {
  furnace:  { name: '熔炉之心', icon: '🔥', desc: '避难所的核心。等级决定其他建筑的上限与新地块的解锁。', baseCost: { wood: 200, food: 150 }, baseTime: 30, max: 10 },
  lumber:   { name: '伐木场', icon: '🌲', desc: '砍伐冻土边缘的针叶林，产出木材。', prod: { wood: 30 }, baseCost: { food: 80 }, baseTime: 15 },
  hunter:   { name: '猎人小屋', icon: '🍖', desc: '猎人在冰原上追踪猎物，产出食物。', prod: { food: 36 }, baseCost: { wood: 80 }, baseTime: 15 },
  coalmine: { name: '煤矿', icon: '⚫', desc: '向冻土深处掘进，开采维持熔炉的煤炭。', prod: { coal: 16 }, baseCost: { wood: 120, food: 80 }, baseTime: 25, unlock: 2 },
  ironmine: { name: '铁矿', icon: '⚙️', desc: '开采裸露的铁矿脉，锻造武器与工具。', prod: { iron: 10 }, baseCost: { wood: 150, food: 120, coal: 60 }, baseTime: 35, unlock: 3 },
  house:    { name: '民居', icon: '🏠', desc: '为幸存者提供温暖的住所。每级 +10 幸存者上限。', baseCost: { wood: 100, food: 60 }, baseTime: 20 },
  barracks: { name: '兵营', icon: '⚔️', desc: '训练士兵。3 级解锁火枪手。', baseCost: { wood: 150, food: 100 }, baseTime: 30, unlock: 2 },
  warehouse:{ name: '仓库', icon: '📦', desc: '保护资源免受风雪侵蚀。每级 +2500 资源容量。', baseCost: { wood: 120, food: 80 }, baseTime: 20, unlock: 2 },
  hospital: { name: '医院', icon: '🏥', desc: '治疗伤兵。容量 = 40 + 40×等级。', baseCost: { wood: 180, food: 120, iron: 40 }, baseTime: 40, unlock: 3 },
  altar:    { name: '英雄祭坛', icon: '🗿', desc: '消耗招募令，召唤冰原上的传奇英雄。', baseCost: { wood: 200, food: 150, coal: 80 }, baseTime: 45, unlock: 2 },
  tower:    { name: '瞭望塔', icon: '🗼', desc: '每级扩大 1 格世界视野；3/6 级各 +1 行军队列。', baseCost: { wood: 160, iron: 50 }, baseTime: 35, unlock: 3 },
  workshop: { name: '工坊', icon: '🛠️', desc: '每 4 分钟产出 1 个加速道具（上限 20）。', baseCost: { wood: 180, iron: 60, coal: 60 }, baseTime: 40, unlock: 3 },
};
const TROOPS = {
  shield: { name: '盾卫', icon: '🛡️', atk: 4, hp: 12, carry: 20, cost: { food: 20, wood: 10 }, time: 3 },
  archer: { name: '猎手', icon: '🏹', atk: 9, hp: 6, carry: 10, cost: { food: 15, wood: 15 }, time: 3 },
  gunner: { name: '火枪手', icon: '🔫', atk: 7, hp: 9, carry: 12, cost: { food: 20, iron: 8 }, time: 4, req: 3 },
};
const HEROES = [
  { id: 'aila', name: '凛冬之刃·艾拉', rar: 'SSR', icon: '🗡️', atk: 30, def: 15, hp: 20 },
  { id: 'brok', name: '熔核工程师·布洛克', rar: 'SSR', icon: '🔧', atk: 20, def: 25, hp: 25 },
  { id: 'kaya', name: '雪境猎手·卡娅', rar: 'SR', icon: '🏹', atk: 22, def: 8, hp: 10 },
  { id: 'hok',  name: '老军医·霍克', rar: 'SR', icon: '💉', atk: 8, def: 18, hp: 20 },
  { id: 'borg', name: '铁壁·博格', rar: 'SR', icon: '🛡️', atk: 10, def: 24, hp: 18 },
  { id: 'duk',  name: '民兵队长·杜克', rar: 'R', icon: '⚔️', atk: 12, def: 10, hp: 8 },
  { id: 'finn', name: '拾荒者·芬恩', rar: 'R', icon: '🎒', atk: 8, def: 8, hp: 12 },
  { id: 'rena', name: '火枪手·蕾娜', rar: 'R', icon: '🔫', atk: 15, def: 5, hp: 6 },
];
const DUPE_XP = { R: 50, SR: 150, SSR: 400 };
const BEASTS = [
  null,
  { name: '狼群', icon: '🐺', power: 60 },
  { name: '雪熊', icon: '🐻‍❄️', power: 180 },
  { name: '冰爪狼王', icon: '🐺', power: 450 },
  { name: '猛犸象', icon: '🦣', power: 1000 },
  { name: '霜龙', icon: '🐉', power: 2200 },
];
const QUESTS = [
  { name: '建立猎人小屋', icon: '🍖', check: s => lvOf('hunter') >= 1, reward: { res: { food: 300, wood: 200 } } },
  { name: '熔炉之心升至 2 级', icon: '🔥', check: s => lvOf('furnace') >= 2, reward: { res: { wood: 300, coal: 120 }, tokens: 1 } },
  { name: '建造兵营', icon: '⚔️', check: s => lvOf('barracks') >= 1, reward: { res: { food: 300, iron: 80 } } },
  { name: '训练 10 名士兵', icon: '🎖️', check: s => s.stats.trained >= 10, reward: { res: { wood: 250 }, xp: 120, survivors: 5 } },
  { name: '招募 1 名英雄', icon: '🗿', check: s => s.heroes.length >= 1, reward: { tokens: 1, xp: 150 } },
  { name: '击败 1 只野兽', icon: '🐺', check: s => s.stats.kills >= 1, reward: { res: { food: 300 }, speedups: 2 } },
  { name: '采集 1 次资源', icon: '📦', check: s => s.stats.gathers >= 1, reward: { res: { wood: 300, coal: 100 } } },
  { name: '熔炉之心升至 3 级', icon: '🔥', check: s => lvOf('furnace') >= 3, reward: { tokens: 1, speedups: 2, survivors: 8 } },
  { name: '营救 5 名幸存者', icon: '🧍', check: s => s.stats.rescued >= 5, reward: { res: { food: 400 }, xp: 200 } },
  { name: '建造医院', icon: '🏥', check: s => lvOf('hospital') >= 1, reward: { res: { iron: 150, wood: 200 } } },
  { name: '击败 3 级野兽', icon: '🐻‍❄️', check: s => !!s.stats.beastLv[3], reward: { tokens: 2, xp: 300, survivors: 10 } },
  { name: '拥有 40 名士兵', icon: '⚔️', check: s => totalTroops() >= 40, reward: { res: { coal: 200 }, speedups: 3 } },
  { name: '任意英雄达到 3 级', icon: '🦸', check: s => s.heroes.some(h => h.lv >= 3), reward: { tokens: 2, survivors: 10 } },
  { name: '熔炉之心升至 4 级', icon: '🔥', check: s => lvOf('furnace') >= 4, reward: { res: { food: 800, wood: 800, iron: 300 } } },
  { name: '击败 5 级野兽', icon: '🐉', check: s => !!s.stats.beastLv[5], reward: { tokens: 3, xp: 500 } },
  ...realmQuests,
];

/* ================= 状态 ================= */
let S = null;
let M = { batch: 10 };
let wiping = false;
const now = () => Date.now();

function genWorld() {
  const tiles = [];
  for (let i = 0; i < 81; i++) {
    if (i === 40) { tiles.push({ type: 'city' }); continue; }
    const x = i % 9, y = Math.floor(i / 9);
    const dist = Math.max(Math.abs(x - 4), Math.abs(y - 4));
    const lv = Math.max(1, Math.min(5, dist + (Math.random() < .4 ? 1 : 0) - (Math.random() < .25 ? 1 : 0)));
    const r = Math.random();
    if (r < .30) {
      const rk = Object.keys(RES)[Math.floor(Math.random() * 4)];
      tiles.push({ type: 'res', rk, lv, amount: lv * 250 });
    } else if (r < .55) {
      tiles.push({ type: 'beast', lv });
    } else if (r < .65) {
      tiles.push({ type: 'ruin', lv });
    } else {
      tiles.push({ type: 'empty' });
    }
  }
  return tiles;
}

function newGame() {
  return {
    v: 1, hookDone: false, view: 'city',
    res: { food: 400, wood: 400, coal: 60, iron: 30 },
    survivors: 12, tokens: 1, xp: 0, speedups: 3,
    slots: [{ b: 'furnace', lv: 1 }, { b: 'lumber', lv: 1 }, null, null, null, null, null, null, null, null, null, null],
    upg: null, training: null, heal: null,
    troops: { shield: 0, archer: 0, gunner: 0 },
    wounded: { shield: 0, archer: 0, gunner: 0 },
    heroes: [], marches: [], world: genWorld(),
    quest: 0, civ: newCiv(), realm: newRealm(), legends:newLegends(),
    stats: { kills: 0, gathers: 0, rescued: 0, trained: 0, recruits: 0, beastLv: {} },
    workshopProg: 0, reports: [], lastSeen: now(), weather: newWeather(), frontier: newFrontier(),
  };
}

function save() { if (wiping) return; S.lastSeen = now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || d.v !== 1) return null;
    return migrateSave(d);
  } catch (e) { return null; }
}

/* ================= 工具 ================= */
const $ = sel => document.querySelector(sel);
const fmt = n => { n = Math.floor(n); if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'; if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K'; return '' + n; };
const ftime = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 3600) return Math.floor(s / 3600) + '时' + Math.floor(s % 3600 / 60) + '分';
  if (s >= 60) return Math.floor(s / 60) + '分' + (s % 60) + '秒';
  return s + '秒';
};

function toast(msg, cls) {
  const t = document.createElement('div');
  t.className = 'toast ' + (cls || '');
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 2800);
}
function openModal(html) {
  $('#modal-root').innerHTML = '<div class="modal-back" data-act="backdrop"><div class="modal"><button class="mclose" data-act="closeModal" title="关闭"><img src="assets/x.svg" alt="关闭"></button>' + html + '</div></div>';
}
function closeModal() { $('#modal-root').innerHTML = ''; }

function lvOf(b) { const s = S.slots.find(x => x && x.b === b); return s ? s.lv : 0; }
function furnaceLv() { return lvOf('furnace'); }
function totalTroops() { return S.troops.shield + S.troops.archer + S.troops.gunner; }
function totalWounded() { return S.wounded.shield + S.wounded.archer + S.wounded.gunner; }
function survivorCap() { return 12 + lvOf('house') * 10; }
function storageCap() { return 1500 + lvOf('warehouse') * 2500 + science('vault')*500 + (wonderBuilt(1)?3000:0); }
function hospCap() { const l = lvOf('hospital'); return l > 0 ? 40 + l * 40 : 0; }
function revealR() { return 1 + lvOf('tower') + science('survey'); }
function maxMarches() { const t = lvOf('tower'); return 1 + (t >= 3 ? 1 : 0) + (t >= 6 ? 1 : 0); }
function tileDist(i) { return Math.max(Math.abs(i % 9 - 4), Math.abs(Math.floor(i / 9) - 4)); }
function revealed(i) { return tileDist(i) <= revealR(); }
function heroById(id) { return S.heroes.find(h => h.id === id); }
function heroDef(id) { return HEROES.find(h => h.id === id); }
function heroAtkPct(h) { const d = heroDef(h.id); return d.atk + 4 * (h.lv - 1) + legendBonus(h.id,'atk'); }
function heroDefPct(h) { const d = heroDef(h.id); return d.def + 3 * (h.lv - 1) + gearLevel(h.id,'coat')*3 + legendBonus(h.id,'def'); }
function heroCarryPct(h) { const d = heroDef(h.id); return d.hp + 2 * (h.lv - 1) + gearLevel(h.id,'pack')*10 + legendBonus(h.id,'carry'); }

function costFor(b, target) {
  const out = {};
  for (const k in BUILDINGS[b].baseCost) out[k] = Math.ceil(BUILDINGS[b].baseCost[k] * Math.pow(1.7, target - 1));
  return out;
}
function timeFor(b, target) { return Math.round(Math.min(600, Math.round(BUILDINGS[b].baseTime * Math.pow(1.55, target - 1))) * 1000 * (1-.05*science('works')-.04*talent('builder'))); }
function canPay(cost) { return Object.keys(cost).every(k => S.res[k] >= cost[k]); }
function pay(cost) { for (const k in cost) S.res[k] -= cost[k]; }
function gainRes(g) {
  const cap = storageCap();
  for (const k in g) S.res[k] = Math.min(cap, S.res[k] + g[k]);
}
function costHtml(cost) {
  return '<span class="costline">' + Object.keys(cost).map(k =>
    '<span class="c ' + (S.res[k] < cost[k] ? 'lack' : '') + '">' + RES[k].icon + fmt(cost[k]) + '</span>').join('') + '</span>';
}
function rewardText(r) {
  const parts = [];
  if (r.res) for (const k in r.res) parts.push(RES[k].icon + fmt(r.res[k]));
  if (r.tokens) parts.push('🎖️×' + r.tokens);
  if (r.xp) parts.push('✨' + r.xp + '经验');
  if (r.speedups) parts.push('⏩×' + r.speedups);
  if (r.survivors) parts.push('🧍×' + r.survivors);
  return parts.join(' ');
}
function applyReward(r) {
  if (r.res) gainRes(r.res);
  if (r.tokens) S.tokens += r.tokens;
  if (r.xp) S.xp += r.xp;
  if (r.speedups) S.speedups = Math.min(20, S.speedups + r.speedups);
  if (r.survivors) {
    const n = Math.max(0, Math.min(r.survivors, survivorCap() - S.survivors));
    S.survivors += n; S.stats.rescued += n;
  }
}

/* ================= 逻辑 tick ================= */
function prodPerMin(b, lv, rate = weatherRate()) {
  const out = {};
  const def = BUILDINGS[b];
  if (!def.prod) return out;
  for (const k in def.prod) out[k] = def.prod[k] * lv * (1 + .05 * (furnaceLv() - 1)) * rate * civicRate();
  return out;
}

function completeUpgrade() {
  const u = S.upg;
  const slot = S.slots[u.slot];
  if (slot) slot.lv = u.target; else S.slots[u.slot] = { b: u.b, lv: u.target };
  S.upg = null;
  progressContract('build');
  toast(BUILDINGS[u.b].icon + ' ' + BUILDINGS[u.b].name + ' 升至 ' + u.target + ' 级', 'good');
  if (u.b === 'furnace') {
    const unlocked = SLOT_UNLOCK.filter(l => l === u.target).length;
    if (unlocked) toast('🔓 解锁了 ' + unlocked + ' 块新地基', 'gold');
  }
}

function resolveAttack(m, t) {
  const hero = m.heroId ? heroById(m.heroId) : null;
  const atkB = hero ? heroAtkPct(hero) : 0;
  const defB = hero ? heroDefPct(hero) : 0;
  let power = 0;
  for (const k in m.troops) power += m.troops[k] * TROOPS[k].atk;
  power *= (1 + atkB / 100);
  const bp = BEASTS[t.lv].power;
  const win = power >= bp;
  let lossRate = win ? Math.min(.55, .35 * Math.pow(bp / power, 1.4)) : .45 + .4 * (1 - power / bp);
  lossRate *= 1 - Math.min(60, defB) / 200;
  const losses = {}, wounded = {}, dead = {};
  const cap = hospCap();
  let wRoom = Math.max(0, cap - totalWounded());
  for (const k in m.troops) {
    const n = m.troops[k];
    const loss = Math.min(n, Math.round(n * lossRate * (.85 + Math.random() * .3)));
    const w = Math.min(loss, Math.round(loss * .6), wRoom);
    wRoom -= w;
    losses[k] = loss; wounded[k] = w; dead[k] = loss - w;
    S.wounded[k] += w;
    m.troops[k] = n - loss;
  }
  let loot = null;
  if (win) {
    const total = Math.round(bp * 2.2);
    loot = { res: {} };
    const keys = Object.keys(RES);
    for (let i = 0; i < 3; i++) {
      const k = keys[Math.floor(Math.random() * 4)];
      loot.res[k] = (loot.res[k] || 0) + Math.round(total / 3 * (.7 + Math.random() * .6));
    }
    if (Math.random() < .25) loot.tokens = 1;
    if (Math.random() < .3) loot.survivors = 2 + Math.floor(Math.random() * 3);
    loot.xp = 25 * t.lv;
    S.stats.kills++;
    S.stats.beastLv[t.lv] = true;
    S.world[m.tile] = { type: 'empty' };
  }
  const report = { win, name: BEASTS[t.lv].name, icon: BEASTS[t.lv].icon, lv: t.lv, power: Math.round(power), bp, losses, wounded, dead, loot, time: now() };
  S.reports.unshift(report);
  S.reports = S.reports.slice(0, 5);
  m.report = report;
  m.loot = loot;
  toast(win ? '⚔️ 讨伐成功！部队携战利品返回' : '💥 讨伐失败，部队撤退', win ? 'good' : 'bad');
}

function deliverLoot(m) {
  for (const k in m.troops) S.troops[k] += m.troops[k];
  if (m.loot) {
    S.frontier.coins += 5;
    progressContract('haul');
    if (m.loot.res) gainRes(m.loot.res);
    if (m.loot.tokens) S.tokens += m.loot.tokens;
    if (m.loot.xp) S.xp += m.loot.xp;
    if (m.loot.survivors) {
      const n = Math.max(0, Math.min(m.loot.survivors, survivorCap() - S.survivors));
      S.survivors += n; S.stats.rescued += n;
    }
    toast('战利品已入库 · 霜币 +5' + (m.loot.survivors ? ' · 救回幸存者' : ''), 'gold');
  }
}

function advanceMarch(m, t) {
  const tile = S.world[m.tile];
  if (m.phase === 'out') {
    if (tile.type === 'empty' || tile.type === 'city') {
      m.phase = 'back'; m.phaseTotal = m.travel; m.tEnd = t + m.travel; m.loot = null;
      return;
    }
    if (m.kind === 'attack') {
      resolveAttack(m, tile);
      m.phase = 'back'; m.phaseTotal = m.travel; m.tEnd = t + m.travel;
    } else {
      m.phase = 'work'; m.phaseTotal = m.workTime; m.tEnd = t + m.workTime;
    }
  } else if (m.phase === 'work') {
    if (m.kind === 'gather') {
      if (tile.type === 'res') {
        let carry = 0;
        const hero = m.heroId ? heroById(m.heroId) : null;
        for (const k in m.troops) carry += m.troops[k] * TROOPS[k].carry;
        if (hero) carry *= 1 + heroCarryPct(hero) / 100;
        const take = Math.min(tile.amount, Math.round(carry));
        tile.amount -= take;
        m.loot = { res: { [tile.rk]: take } };
        if (tile.amount <= 0) S.world[m.tile] = { type: 'empty' };
        S.stats.gathers++;
      }
    } else if (m.kind === 'ruin') {
      if (tile.type === 'ruin') {
        const n = 3 + Math.floor(Math.random() * 4);
        const rk = Object.keys(RES)[Math.floor(Math.random() * 4)];
        m.loot = { survivors: n, res: { [rk]: 100 + Math.floor(Math.random() * 80) }, tokens: Math.random() < .2 ? 1 : 0 };
        S.world[m.tile] = { type: 'empty' };
        toast('🏚️ 废墟中救出了 ' + n + ' 名幸存者！', 'gold');
      }
    }
    m.phase = 'back'; m.phaseTotal = m.travel; m.tEnd = t + m.travel;
  } else if (m.phase === 'back') {
    deliverLoot(m);
    S.marches = S.marches.filter(x => x.id !== m.id);
  }
}

function tickQueues(t) {
  if (S.upg && t >= S.upg.end) completeUpgrade();
  if (S.training && t >= S.training.end) {
    S.troops[S.training.type] += S.training.count;
    S.stats.trained += S.training.count;
    toast(TROOPS[S.training.type].icon + ' ' + S.training.count + ' 名' + TROOPS[S.training.type].name + '训练完成', 'good');
    S.training = null;
  }
  if (S.heal && t >= S.heal.end) {
    for (const k in S.wounded) { S.troops[k] += S.wounded[k]; S.wounded[k] = 0; }
    toast('🏥 伤兵已全部康复归队', 'good');
    S.heal = null;
  }
  for (const m of [...S.marches]) {
    let guard = 0;
    while (m.tEnd <= t && S.marches.includes(m) && guard++ < 8) advanceMarch(m, t);
  }
}

let respawnT = 0;
function logicTick(dt) {
  const t = now();
  tickRealm(dt,false);
  const cap = storageCap();
  const rate = document.hidden ? 1 : weatherRate();
  for (const slot of S.slots) {
    if (!slot) continue;
    const p = prodPerMin(slot.b, slot.lv, rate);
    for (const k in p) S.res[k] = Math.min(cap, S.res[k] + p[k] / 60 * dt);
  }
  if (lvOf('workshop') > 0) {
    S.workshopProg += dt;
    while (S.workshopProg >= 240 && S.speedups < 20) { S.workshopProg -= 240; S.speedups++; toast('🛠️ 工坊产出 ⏩ 加速×1', 'good'); }
    if (S.speedups >= 20) S.workshopProg = Math.min(S.workshopProg, 240);
  }
  if (!document.hidden) tickWeather(dt);
  tickQueues(t);
  respawnT += dt;
  if (respawnT >= 45) {
    respawnT = 0;
    const empties = S.world.map((x, i) => x.type === 'empty' ? i : -1).filter(i => i >= 0);
    if (empties.length) {
      const i = empties[Math.floor(Math.random() * empties.length)];
      const dist = tileDist(i);
      const lv = Math.max(1, Math.min(5, dist + (Math.random() < .4 ? 1 : 0)));
      const r = Math.random();
      if (r < .5) S.world[i] = { type: 'beast', lv };
      else if (r < .85) S.world[i] = { type: 'res', rk: Object.keys(RES)[Math.floor(Math.random() * 4)], lv, amount: lv * 250 };
      else S.world[i] = { type: 'ruin', lv };
    }
  }
}

function applyOffline() {
  const dt = Math.min(7200, Math.max(0, (now() - S.lastSeen) / 1000));
  settleCaravans();
  if (dt < 15) return;
  const before = { ...S.res };
  tickRealm(dt,true);
  const cap = storageCap();
  for (const slot of S.slots) {
    if (!slot) continue;
    const p = prodPerMin(slot.b, slot.lv, 1);
    for (const k in p) S.res[k] = Math.min(cap, S.res[k] + p[k] / 60 * dt);
  }
  tickQueues(now());
  if (lvOf('workshop') > 0) {
    S.workshopProg += dt;
    while (S.workshopProg >= 240 && S.speedups < 20) { S.workshopProg -= 240; S.speedups++; }
    if (S.speedups >= 20) S.workshopProg = Math.min(S.workshopProg, 240);
  }
  const gains = Object.keys(RES).filter(k => S.res[k] - before[k] >= 1)
    .map(k => RES[k].icon + '+' + fmt(S.res[k] - before[k])).join(' ');
  if (gains) toast('🌙 离线 ' + ftime(dt * 1000) + '：' + gains, 'gold');
}

/* ================= 渲染 ================= */
function renderTopbar() {
  const cap = storageCap();
  const chip = (icon, title, value) => `<span class="reschip" title="${title}"><img src="assets/${icon}.svg" alt="${title}">${value}</span>`;
  const icons = { food:'beef', wood:'trees', coal:'mountain', iron:'cog' };
  $('#resbar').innerHTML = Object.keys(RES).map(k => chip(icons[k], RES[k].name + ' / 容量 ' + fmt(cap), fmt(S.res[k]))).join('') +
    chip('user', '幸存者', `${S.survivors}<small>/${survivorCap()}</small>`) + chip('medal', '招募令', S.tokens) +
    chip('sparkles', '英雄经验', fmt(S.xp)) + chip('fast-forward', '加速道具', S.speedups);
}

function renderQuestChip() {
  const el = $('#questchip');
  if (S.quest >= QUESTS.length) {
    el.className = '';
    el.innerHTML = '<span class="qtag">北境盟主</span><span class="qtxt">四章已完成 · 查看公会委托</span>';
    return;
  }
  const q = QUESTS[S.quest];
  const ready = q.check(S);
  el.className = ready ? 'ready' : '';
  el.innerHTML = '<span class="qtag">主线 ' + (S.quest + 1) + '/' + QUESTS.length + '</span><span class="qtxt">' + q.name + '</span><span class="qstate">' + (ready ? '可领取' : '进行中 ›') + '</span>';
}

function buildingCardInfo(slot) {
  const b = slot.b, lv = slot.lv;
  const def = BUILDINGS[b];
  if (def.prod) {
    const p = prodPerMin(b, lv);
    return Object.keys(p).map(k => RES[k].icon + '+' + Math.round(p[k]) + '/分').join(' ');
  }
  if (b === 'furnace') return '城市核心 · 炉温 ' + (lv * 12) + '°C';
  if (b === 'house') return '幸存者上限 ' + survivorCap();
  if (b === 'warehouse') return '容量 ' + fmt(storageCap());
  if (b === 'barracks') return S.training ? '训练中…' : '点击训练部队';
  if (b === 'hospital') return '伤兵 ' + totalWounded() + '/' + hospCap();
  if (b === 'altar') return '英雄 ' + S.heroes.length + ' 名';
  if (b === 'tower') return '视野 ' + revealR() + ' 格 · 队列 ' + maxMarches();
  if (b === 'workshop') return '⏩ ' + Math.floor(S.workshopProg / 240 * 100) + '%';
  return '';
}

const plots = [[50,45],[22,55],[78,55],[32,73],[68,73],[35,27],[14,35],[86,35],[50,88],[12,85],[88,85],[65,27]];
function renderCity() {
  const fl = furnaceLv();
  let h = '<div class="city-map"><button id="forecast" data-act="forecast" aria-haspopup="dialog"></button>';
  h += cityClock()+`<button class="panorama" data-act="panorama" aria-pressed="${!!M.panorama}">${trailIcon('mountain')}${M.panorama?'返回城建':'观景'}</button>`;
  S.slots.forEach((slot, i) => {
    const pos = `style="left:${plots[i][0]}%;top:${plots[i][1]}%" data-act="slot" data-i="${i}"`;
    if (SLOT_UNLOCK[i] > fl) {
      h += `<button class="plot frozen" ${pos} title="熔炉 ${SLOT_UNLOCK[i]} 级解锁"><img src="assets/lock-keyhole.svg" alt="锁定">${SLOT_UNLOCK[i]}</button>`;
      return;
    }
    const upgHere = S.upg && S.upg.slot === i;
    if (!slot && !upgHere) {
      h += `<button class="plot vacant" ${pos}><img src="assets/plus.svg" alt="">建造</button>`;
      return;
    }
    const b = upgHere && !slot ? S.upg.b : slot.b;
    const lv = slot ? slot.lv : 0;
    const def = BUILDINGS[b];
    h += `<button class="plot ${b}" ${pos} title="${slot ? buildingCardInfo(slot) : '建造中'}">${districtArt(b,lv,upgHere)}${def.name} <b>${lv || ''}</b>`;
    if (upgHere) {
      const pct = Math.min(100, (1 - (S.upg.end - now()) / S.upg.total) * 100);
      h += '<div class="pbar fire"><i style="width:' + pct + '%"></i></div>';
    }
    h += '</button>';
  });
  h += '</div>';
  if (S.upg) {
    h += '<div class="build-queue">' +
      '<span style="flex:1;font-size:12px">' + BUILDINGS[S.upg.b].icon + ' ' + BUILDINGS[S.upg.b].name + ' → ' + S.upg.target + ' 级 · ' + ftime(S.upg.end - now()) + '</span>' +
      '<button class="btn sm gold" data-act="speedup" data-q="upg" ' + (S.speedups < 1 ? 'disabled' : '') + '>⏩ 加速</button></div>';
  }
  return h;
}

function tileEmoji(t) {
  if (t.type === 'city') return '🏰';
  if (t.type === 'res') return RES[t.rk].icon;
  if (t.type === 'beast') return BEASTS[t.lv].icon;
  if (t.type === 'ruin') return '🏚️';
  return '❄️';
}

const terrainIcons = { city:'castle', beast:'paw-print', ruin:'tent-tree', food:'beef', wood:'trees', coal:'mountain', iron:'cog' };
const terrainNames = { city:'避难所', beast:'野兽', ruin:'废墟', res:'资源', empty:'雪地' };
function tileName(t) {
  return t.type === 'res' ? RES[t.rk].name : t.type === 'beast' ? BEASTS[t.lv].name : terrainNames[t.type];
}
function travelTime(i) {
  return Math.round((tileDist(i) * 4 + 6) / (1 + .1 * lvOf('tower'))) * 1000 * (1-.05*science('sled')-.04*talent('guide'));
}

function mapRoute(m) {
  const dx = m.tile % 9 - 4, dy = Math.floor(m.tile / 9) - 4;
  const progress = Math.min(1, Math.max(0, (m.tEnd - now()) / m.phaseTotal));
  const pos = m.phase === 'work' ? 1 : m.phase === 'back' ? progress : 1 - progress;
  return `<div class="route" style="width:${Math.hypot(dx,dy)*100/9}%;transform:rotate(${Math.atan2(dy,dx)}rad)"><i style="left:${pos*100}%"></i></div>`;
}

function renderWorld() {
  return realmNavigation() + ({land:renderLand, diplomacy:renderDiplomacy, wonders:renderWonders,trial:renderTrial}[S.realm.tab] || renderWilds)();
}
function renderWilds() {
  const filter = M.filter || 'all';
  const counts = { res:0, beast:0, ruin:0 };
  const nearby = [];
  let h = '<div id="worldwrap"><section class="atlas"><header><h2>北境荒原</h2><span>视野半径　' + Math.min(revealR(),4) + ' 格</span></header><div class="wgrid">';
  S.world.forEach((t, i) => {
    if (!revealed(i)) { h += `<button class="wtile fog" data-act="tile" data-i="${i}" title="迷雾 · 升级瞭望塔" tabindex="-1"></button>`; return; }
    if (filter === 'sites' && uncharted(i)) {
      h += `<button class="wtile landmark" data-act="civic" data-op="site" data-id="${i}" title="${civicSites[i][0]}"><span>${trailIcon('sparkles')}</span></button>`;
      return;
    }
    if (t.type in counts) counts[t.type]++;
    const busy = S.marches.some(m => m.tile === i);
    const visible = filter === 'all' || filter === t.type || t.type === 'city' || busy;
    if (!visible || t.type === 'empty') { h += '<div class="wtile"></div>'; return; }
    if (t.type !== 'city' && !busy) nearby.push(i);
    const label = tileName(t) + (t.lv ? ` Lv.${t.lv}` : '');
    h += `<button class="wtile ${t.type}" data-act="tile" data-i="${i}" title="${label}" aria-label="${label}"><span><img src="assets/${terrainIcons[t.rk || t.type]}.svg" alt="">${t.lv ? `<b>${t.lv}</b>` : ''}</span></button>`;
  });
  h += S.marches.map(mapRoute).join('') + '</div><div class="wlegend">';
  for (const key of ['all', 'res', 'beast', 'ruin']) {
    h += `<button data-act="filterMap" data-filter="${key}" aria-pressed="${filter === key}">${key === 'all' ? '全部' : terrainNames[key]+' '+counts[key]}</button>`;
  }
  h += `<button data-act="filterMap" data-filter="sites" aria-pressed="${filter==='sites'}">遗址 ${visibleSites().length}</button></div></section><section class="field-log">`;
  if(filter==='sites') h += siteList();

  h += `<header><h2>行军队列</h2><span>${S.marches.length} / ${maxMarches()}</span></header><div class="panel">`;
  if (!S.marches.length) h += '<div class="dim standby"><img src="assets/compass.svg" alt="">部队待命</div>';
  for (const m of S.marches) {
    const t = S.world[m.tile];
    const pct = Math.min(100, (1 - (m.tEnd - now()) / m.phaseTotal) * 100);
    const phaseTxt = { out: '前往', work: m.kind === 'gather' ? '采集中' : '探索中', back: '返回' }[m.phase];
    const n = Object.values(m.troops).reduce((a, b) => a + b, 0);
    h += '<div class="marchrow"><img src="assets/flag.svg" alt="">' +
      '<div class="mbody"><div>' + phaseTxt + ' · ' + (m.phase === 'back' ? '避难所' : tileName(t)) + ' · ' + n + ' 人 · ' + ftime(m.tEnd - now()) + '</div>' +
      '<div class="pbar ' + (m.phase === 'back' ? 'good' : '') + '"><i style="width:' + pct + '%"></i></div></div>' +
      (m.phase !== 'back' ? '<button class="btn sm ghost" data-act="recall" data-id="' + m.id + '">召回</button>' : '') +
      '<button class="btn sm ghost" title="加速 60 秒" data-act="speedup" data-q="march" data-id="' + m.id + '" ' + (S.speedups < 1 ? 'disabled' : '') + '><img src="assets/fast-forward.svg" alt="加速"></button></div>';
  }
  h += '</div>';
  if (S.reports.length) {
    h += '<header><h2>近期战报</h2></header><div class="panel">';
    for (const r of S.reports.slice(0, 3)) {
      h += '<div class="marchrow"><img src="assets/paw-print.svg" alt=""><div class="mbody" style="font-size:12px">' +
        (r.win ? '<span class="good">胜利</span>' : '<span class="bad">失败</span>') + ' · ' + r.name + ' Lv.' + r.lv + '</div>' +
        '<button class="btn sm ghost" data-act="report" data-id="' + r.time + '">查看</button></div>';
    }
    h += '</div>';
  }
  h += '<header><h2>附近目标</h2><span>单程用时</span></header>';
  if (!nearby.length) h += '<p class="dim">视野内暂无可用目标</p>';
  for (const i of nearby.sort((a,b) => tileDist(a) - tileDist(b)).slice(0,5)) {
    const t = S.world[i];
    const detail = t.type === 'res' ? `储量 ${t.amount}` : t.type === 'beast' ? `战力 ${BEASTS[t.lv].power}` : '搜救';
    h += `<button class="target-row" data-act="tile" data-i="${i}"><img src="assets/${terrainIcons[t.rk || t.type]}.svg" alt="">${tileName(t)} Lv.${t.lv}<span>${detail}</span>${ftime(travelTime(i))}</button>`;
  }
  h += '</section></div>';
  return h;
}

function portrait(d) {
  const look = S.frontier.equipped[d.id] ? d.id+'-alt' : d.id;
  return `<img class="portrait" src="assets/${look}.webp" alt="">`;
}

function renderHeroes() {
  const d = heroDef(M.hero || S.heroes[0]?.id) || HEROES[0];
  const owned = heroById(d.id);
  const stats = owned || { id: d.id, lv: 1 };
  const cost = stats.lv * 120;
  const [role, name] = d.name.split('·');
  const altar = lvOf('altar');
  const roster = HEROES.map(hero => {
    const member = heroById(hero.id);
    return `<button class="candidate ${hero.rar}" data-act="inspectHero" data-id="${hero.id}" aria-pressed="${hero === d}" title="${hero.name}">
      ${portrait(hero)}<b>${hero.rar}</b><span>${hero.name.split('·')[1]}${member ? ' · '+member.lv : ''}</span></button>`;
  }).join('');
  return `<div class="gallery">
    <section class="featured ${d.rar}">${portrait(d)}<canvas class="living-portrait" aria-hidden="true"></canvas>
      <div class="identity"><b>${d.rar}　${role}</b><h2>${name}</h2>
      <span>${owned ? '已入队　Lv.'+stats.lv : '未招募　·　初始属性'}</span></div>
      ${skins[d.id] ? `<button class="wardrobe" data-act="preview" data-id="${d.id}">${S.frontier.equipped[d.id] ? skins[d.id].name : '试装'}</button>` : ''}
    </section>
    <section class="registry">
      <header><h2>北境英雄</h2><span>已招募　${S.heroes.length} / ${HEROES.length}</span></header>
      <div class="roster">${roster}</div>
      <div class="bonuses"><span>攻击<b>+${heroAtkPct(stats)}%</b></span><span>减伤<b>+${heroDefPct(stats)}%</b></span><span>负重<b>+${heroCarryPct(stats)}%</b></span></div>
      ${heroChronicle(d,owned)}
      ${owned?heroAscension(d.id):''}
      ${owned ? `<div class="roster-action"><span>英雄经验　${fmt(S.xp)}</span><button class="btn" data-act="heroUp" data-id="${d.id}" ${S.xp < cost ? 'disabled' : ''}>升级 · ${cost} 经验</button></div>` : ''}
      <div class="roster-action"><span>${altar ? `招募令　${S.tokens}<small>重复英雄转化为经验</small>` : '熔炉 2 级解锁英雄祭坛'}</span>
      ${altar ? `<button class="btn gold" data-act="recruit" ${S.tokens ? '' : 'disabled'}>随机招募 ×1</button>` : '<button class="btn gold" data-act="nav" data-view="city">前往城市</button>'}</div>
    </section></div>`;
}

function renderQuests() {
  let h = `<div class="switches mission-tabs"><button data-act="missionTab" data-id="story" aria-pressed="${!M.guild&&!M.honors}">北境史诗 · ${S.quest}/${QUESTS.length}</button><button data-act="missionTab" data-id="guild" aria-pressed="${!!M.guild}">北境公会${contractReady()?' · 可领':''}</button><button data-act="missionTab" data-id="honors" aria-pressed="${!!M.honors}">每日与成就</button></div>`;
  if(M.honors) return h+renderHonors();
  if (M.guild) return h + renderGuild();
  const chapter=M.chapter ?? currentChapter();
  h += chapterIntro(chapter);
  QUESTS.forEach((q, i) => {
    if(chapterOf(i)!==chapter) return;
    const done = i < S.quest;
    const cur = i === S.quest;
    const ready = cur && q.check(S);
    h += '<div class="questrow ' + (done ? 'done' : cur ? 'cur' : 'locked') + '">' +
      '<span class="qic">' + (done ? '<img src="assets/check.svg" alt="完成">' : String(i+1).padStart(2,'0')) + '</span><div class="qbody">' +
      '<div class="qname">' + q.name + '</div><div class="qrew">' + questPrizes(q.reward) + '</div></div>' +
      (ready ? '<button class="btn fire sm" data-act="claim">领取</button>' : cur && q.tab ? realmButton('tab',q.tab,'前往') : cur ? '<span class="dim" style="font-size:11px">进行中</span>' : '') +
      '</div>';
  });
  if (S.quest >= QUESTS.length && chapter===3) h += '<div class="panel gold">北境盟主 · 三城共同点亮了冰原上的第一条长明航线。</div>';
  return h;
}

let lastViewHtml;
function renderAll() {
  rolloverSeason();
  refreshDay();
  $('#app').dataset.theme=S.legends.theme;
  $('#app').dataset.trim=S.legends.trim;
  const changed = $('#app').dataset.view !== S.view;
  $('#app').dataset.view = S.view;
  $('#app').classList.toggle('panoramic',S.view==='city' && !!M.panorama);
  renderTopbar();
  renderQuestChip();
  const v = $('#view');
  const html = { city: renderCity, civ: renderCiv, world: renderWorld, heroes: renderHeroes, quests: renderQuests, expedition: renderExpedition, store: renderStore }[S.view]();
  if (html !== lastViewHtml) {
    const st = changed ? 0 : v.scrollTop;
    v.innerHTML = lastViewHtml = html;
    v.scrollTop = st;
    mountLivingView();
  }
  document.querySelectorAll('.navbtn').forEach(b => b.classList.toggle('on', b.dataset.view === S.view));
  $('.navbtn[data-view=quests]').classList.toggle('payday',contractReady()||honorsReady());
  $('.navbtn[data-view=world]').classList.toggle('payday',!!S.realm.crisis);
  renderWeather();
}

/* ================= 弹窗 ================= */
function upgradeSection(i) {
  const slot = S.slots[i];
  if (!slot) return '';
  const b = slot.b, def = BUILDINGS[b];
  const maxLv = b === 'furnace' ? def.max : furnaceLv();
  if (slot.lv >= maxLv) {
    return '<div class="msub">' + (b === 'furnace' ? '已达当前最高等级。' : '建筑等级受熔炉之心限制（当前 ' + maxLv + ' 级），先升级熔炉。') + '</div>';
  }
  const target = slot.lv + 1;
  const cost = costFor(b, target);
  const time = timeFor(b, target);
  const busy = !!S.upg;
  const afford = canPay(cost);
  let h = '<div class="mrow"><span>升至 ' + target + ' 级</span><span>' + costHtml(cost) + '</span></div>' +
    '<div class="mrow"><span>耗时</span><span class="dim">' + ftime(time) + '</span></div>';
  if (S.upg && S.upg.slot === i) {
    h += '<div class="mactions"><button class="btn gold" data-act="speedup" data-q="upg" ' + (S.speedups < 1 ? 'disabled' : '') + '>⏩ 加速 (-60秒)</button></div>';
  } else {
    h += '<div class="mactions"><button class="btn fire" data-act="upgrade" data-i="' + i + '" ' + (busy || !afford ? 'disabled' : '') + '>' +
      (busy ? '队列忙碌' : !afford ? '资源不足' : '🔨 升级') + '</button></div>';
  }
  return h;
}

function productionRows(slot) {
  const output = level => Object.entries(prodPerMin(slot.b, level))
    .map(([k, amount]) => `${RES[k].name} +${Math.round(amount*10)/10}/分`).join(' ');
  let h = `<div class="mrow"><span>当前产出</span><span>${output(slot.lv)}</span></div>`;
  if (weatherRate() < 1) h += `<div class="mrow"><span>暴雪影响</span><span class="bad">产量降至 ${weatherRate()*100}%</span></div>`;
  if (slot.lv < furnaceLv()) h += `<div class="mrow"><span>下一级</span><span class="good">${output(slot.lv+1)}</span></div>`;
  return h;
}

function openBuilding(i) {
  const slot = S.slots[i];
  if (!slot) {
    if (S.upg && S.upg.slot === i) {
      const pct = Math.min(100, (1 - (S.upg.end - now()) / S.upg.total) * 100);
      openModal('<h3>' + BUILDINGS[S.upg.b].icon + ' ' + BUILDINGS[S.upg.b].name + ' 建造中</h3>' +
        '<div class="pbar fire" style="margin:10px 0"><i style="width:' + pct + '%"></i></div>' +
        '<div class="msub">剩余 ' + ftime(S.upg.end - now()) + '</div>' +
        '<div class="mactions"><button class="btn gold" data-act="speedup" data-q="upg" ' + (S.speedups < 1 ? 'disabled' : '') + '>⏩ 加速 (-60秒)</button></div>');
      return;
    }
    return openBuildMenu(i);
  }
  const b = slot.b, def = BUILDINGS[b];
  let h = districtHeader(slot) + '<div class="msub">' + def.desc + '</div>';

  if (b === 'barracks') {
    if (S.training) {
      const pct = Math.min(100, (1 - (S.training.end - now()) / S.training.total) * 100);
      h += '<div class="panel" style="margin-bottom:10px"><div style="font-size:12px;margin-bottom:6px">' + TROOPS[S.training.type].icon + ' 训练 ' + S.training.count + ' 名' + TROOPS[S.training.type].name + ' · ' + ftime(S.training.end - now()) + '</div>' +
        '<div class="pbar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="mactions"><button class="btn sm gold" data-act="speedup" data-q="training" ' + (S.speedups < 1 ? 'disabled' : '') + '>⏩ 加速</button></div></div>';
    } else {
      h += '<div class="batchsel">' + [5, 10, 25].map(n => '<button data-act="batch" data-n="' + n + '" class="' + (M.batch === n ? 'on' : '') + '">×' + n + '</button>').join('') + '</div>';
      for (const k in TROOPS) {
        const t = TROOPS[k];
        if (t.req && slot.lv < t.req) {
          h += '<div class="trainrow" style="opacity:.45"><span class="tic">🔒</span><div class="tbody"><div class="tname">' + t.name + '</div><div class="dim">兵营 ' + t.req + ' 级解锁</div></div></div>';
          continue;
        }
        const cost = {}; for (const r in t.cost) cost[r] = t.cost[r] * M.batch;
        const time = t.time * M.batch * 1000;
        const ok = canPay(cost) && S.survivors >= M.batch;
        h += '<div class="trainrow"><span class="tic">' + t.icon + '</span><div class="tbody">' +
          '<div class="tname">' + t.name + ' <span class="dim" style="font-weight:400">⚔️' + t.atk + ' ❤️' + t.hp + ' 📦' + t.carry + '</span></div>' +
          '<div>' + costHtml(cost) + ' <span class="dim">🧍' + M.batch + ' · ' + ftime(time) + '</span></div></div>' +
          '<button class="btn sm" data-act="train" data-type="' + k + '" ' + (ok ? '' : 'disabled') + '>训练</button></div>';
      }
      h += '<div class="msub">训练消耗幸存者（每人 1 名）。营救幸存者来扩充兵源。</div>';
    }
  } else if (b === 'hospital') {
    const w = totalWounded();
    h += '<div class="mrow"><span>伤兵</span><span>' + w + ' / ' + hospCap() + '</span></div>';
    for (const k in S.wounded) if (S.wounded[k]) h += '<div class="mrow"><span>' + TROOPS[k].icon + ' ' + TROOPS[k].name + '</span><span>' + S.wounded[k] + '</span></div>';
    if (S.heal) {
      const pct = Math.min(100, (1 - (S.heal.end - now()) / S.heal.total) * 100);
      h += '<div class="pbar good" style="margin-top:8px"><i style="width:' + pct + '%"></i></div><div class="msub">治疗中 · ' + ftime(S.heal.end - now()) + '</div>' +
        '<div class="mactions"><button class="btn sm gold" data-act="speedup" data-q="heal" ' + (S.speedups < 1 ? 'disabled' : '') + '>⏩ 加速</button></div>';
    } else if (w > 0) {
      const cost = { food: w * 8 };
      h += '<div class="mrow"><span>治疗全部</span><span>' + costHtml(cost) + '</span></div>' +
        '<div class="mactions"><button class="btn" data-act="heal" ' + (canPay(cost) ? '' : 'disabled') + '>🏥 开始治疗 (' + ftime(Math.max(10, w * 2) * 1000) + ')</button></div>';
    } else {
      h += '<div class="msub">没有伤兵。战斗中的损失有 60% 会成为可治疗的伤兵。</div>';
    }
  } else if (b === 'altar') {
    h += '<div class="mrow"><span>招募令</span><span>🎖️ ' + S.tokens + '</span></div>' +
      '<div class="msub">概率：SSR 10% · SR 30% · R 60%。重复英雄转化为经验。</div>' +
      '<div class="mactions"><button class="btn gold" data-act="recruit" ' + (S.tokens < 1 ? 'disabled' : '') + '>🗿 招募 ×1</button></div>';
  } else if (b === 'workshop') {
    const pct = Math.floor(S.workshopProg / 240 * 100);
    h += '<div class="mrow"><span>下一个 ⏩</span><span>' + pct + '%</span></div><div class="pbar"><i style="width:' + pct + '%"></i></div>';
  } else if (def.prod) {
    h += `<div id="production" data-slot="${i}">${productionRows(slot)}</div>`;
  } else if (b === 'house') {
    h += '<div class="mrow"><span>幸存者上限</span><span>' + survivorCap() + '</span></div>';
  } else if (b === 'warehouse') {
    h += '<div class="mrow"><span>资源容量</span><span>' + fmt(storageCap()) + '</span></div>';
  } else if (b === 'tower') {
    h += '<div class="mrow"><span>视野半径</span><span>' + revealR() + ' 格</span></div><div class="mrow"><span>行军队列</span><span>' + maxMarches() + '</span></div>';
  } else if (b === 'furnace') {
    h += '<div class="mrow"><span>建筑等级上限</span><span>' + slot.lv + ' 级</span></div>' +
      '<div class="mrow"><span>全局产出加成</span><span>+' + Math.round((slot.lv - 1) * 5) + '%</span></div>';
  }
  h += upgradeSection(i);
  openModal(h);
  paintDistricts();
}

function openBuildMenu(i) {
  const fl = furnaceLv();
  let h = '<h3>🏗️ 选择建筑</h3><div class="msub">每种建筑只能建造一座。建造队列一次只能进行一项工程。</div>';
  let any = false;
  for (const b in BUILDINGS) {
    if (b === 'furnace') continue;
    if (lvOf(b) > 0 || (S.upg && S.upg.b === b)) continue;
    const def = BUILDINGS[b];
    const unlock = def.unlock || 1;
    if (unlock > fl) continue;
    any = true;
    const cost = costFor(b, 1);
    h += '<button class="buildopt" data-act="build" data-b="' + b + '" data-i="' + i + '" ' + (S.upg || !canPay(cost) ? 'disabled style="opacity:.5"' : '') + '>' +
      '<span class="oic">' + def.icon + '</span><span class="obody"><span class="oname">' + def.name + '</span>' +
      '<div class="odesc">' + def.desc + '</div><div style="margin-top:4px">' + costHtml(cost) + ' <span class="dim" style="font-size:11px">⏳' + ftime(timeFor(b, 1)) + '</span></div></span></button>';
  }
  if (!any) h += '<div class="msub">当前没有可建造的建筑。升级熔炉之心解锁更多。</div>';
  openModal(h);
}

function openTile(i) {
  const t = S.world[i];
  if (t.type === 'city') { S.view = 'city'; renderAll(); return; }
  if (!revealed(i)) { toast('❄ 迷雾笼罩，需要升级瞭望塔', 'bad'); return; }
  if (t.type === 'empty') { toast('❄️ 这里只有皑皑白雪'); return; }
  let h = '';
  if (t.type === 'res') {
    h = '<h3>' + RES[t.rk].icon + ' ' + RES[t.rk].name + '资源点 <span class="blv ice" style="font-size:12px">Lv.' + t.lv + '</span></h3>' +
      '<div class="mrow"><span>剩余储量</span><span>' + fmt(t.amount) + '</span></div>' +
      '<div class="msub">派遣部队采集。负重取决于兵种与英雄。</div>' +
      '<div class="mactions"><button class="btn" data-act="marchOpen" data-i="' + i + '" data-kind="gather">⛏️ 派遣采集</button></div>';
  } else if (t.type === 'beast') {
    const b = BEASTS[t.lv];
    h = '<h3>' + b.icon + ' ' + b.name + ' <span class="blv ice" style="font-size:12px">Lv.' + t.lv + '</span></h3>' +
      '<div class="mrow"><span>敌方战力</span><span class="bad">' + fmt(b.power) + '</span></div>' +
      '<div class="msub">击败野兽获得资源、经验，可能救出幸存者与招募令。战损的 60% 进入医院。</div>' +
      '<div class="mactions"><button class="btn fire" data-act="marchOpen" data-i="' + i + '" data-kind="attack">⚔️ 派遣进攻</button></div>';
  } else if (t.type === 'ruin') {
    h = '<h3>🏚️ 废弃营地 <span class="blv ice" style="font-size:12px">Lv.' + t.lv + '</span></h3>' +
      '<div class="msub">废墟下可能藏着幸存者与物资。探索一次后废墟将消失。</div>' +
      '<div class="mactions"><button class="btn" data-act="marchOpen" data-i="' + i + '" data-kind="ruin">🔦 派遣探索</button></div>';
  }
  openModal(h);
}

function openMarch(i, kind) {
  const t = S.world[i];
  const avail = totalTroops();
  if (avail < 1) { toast('没有可用士兵，先去兵营训练', 'bad'); return; }
  if (S.marches.length >= maxMarches()) { toast('行军队列已满（升级瞭望塔增加队列）', 'bad'); return; }
  const travel = travelTime(i);
  let h = '<h3>' + (kind === 'attack' ? '⚔️ 进攻' : kind === 'gather' ? '⛏️ 采集' : '🔦 探索') + ' ' + tileEmoji(t) + '</h3>' +
    '<div class="msub">单程约 ' + ftime(travel) + '。' + (kind === 'attack' ? '敌方战力 ' + fmt(BEASTS[t.lv].power) + '。' : '') + '</div>';
  for (const k in TROOPS) {
    h += '<div class="field"><label>' + TROOPS[k].icon + ' ' + TROOPS[k].name + '（可用 ' + S.troops[k] + '）</label>' +
      '<input type="number" id="mt_' + k + '" min="0" max="' + S.troops[k] + '" value="0"></div>';
  }
  h += '<div class="field"><label>领军英雄（可选）</label><select id="mhero"><option value="">— 不带英雄 —</option>' +
    S.heroes.map(x => '<option value="' + x.id + '">' + heroDef(x.id).icon + ' ' + heroDef(x.id).name + ' Lv.' + x.lv + ' (⚔️+' + heroAtkPct(x) + '%)</option>').join('') + '</select></div>';
  h += '<div class="mactions"><button class="btn ghost" data-act="fillAll" data-i="' + i + '">全部派遣</button>' +
    '<button class="btn fire" data-act="dispatch" data-i="' + i + '" data-kind="' + kind + '">🚩 出发</button></div>';
  openModal(h);
}

function openReport(r) {
  let h = '<h3>' + (r.win ? '🎉 讨伐成功' : '💥 讨伐失败') + '</h3>' +
    '<div class="msub">' + r.icon + ' ' + r.name + ' Lv.' + r.lv + ' · 我方战力 ' + fmt(r.power) + ' vs 敌方 ' + fmt(r.bp) + '</div>';
  h += '<div class="section-title" style="margin-top:4px">损失</div>';
  for (const k in r.losses) {
    if (!r.losses[k]) continue;
    h += '<div class="reportline"><span>' + TROOPS[k].icon + ' ' + TROOPS[k].name + '</span><span><span class="bad">-' + r.losses[k] + '</span> <span class="dim">(伤 ' + r.wounded[k] + ' / 亡 ' + r.dead[k] + ')</span></span></div>';
  }
  if (r.loot) {
    h += '<div class="section-title">战利品</div><div class="reportline"><span>' + rewardText(r.loot) + '</span></div>';
  }
  openModal(h);
}

function openSettings() {
  openModal('<h3>⚙️ 设置</h3>' +
    '<div class="mrow"><span>存档</span><span class="dim">自动保存于本浏览器</span></div>' +
    '<div class="mrow"><span>上次保存</span><span class="dim">' + new Date(S.lastSeen).toLocaleTimeString() + '</span></div>' +
    archiveControls() +
    '<div class="mactions"><button class="btn danger" data-act="reset">🗑️ 重置存档</button></div>');
}

/* ================= 行为 ================= */
function startUpgrade(i) {
  const slot = S.slots[i];
  if (!slot || S.upg) return;
  const target = slot.lv + 1;
  const maxLv = slot.b === 'furnace' ? BUILDINGS.furnace.max : furnaceLv();
  if (target > maxLv) return;
  const cost = costFor(slot.b, target);
  if (!canPay(cost)) return;
  pay(cost);
  const total = timeFor(slot.b, target);
  S.upg = { slot: i, b: slot.b, target, end: now() + total, total };
  closeModal(); renderAll(); save();
}

function startBuild(i, b) {
  if (S.upg || S.slots[i] || lvOf(b) > 0) return;
  const cost = costFor(b, 1);
  if (!canPay(cost)) return;
  pay(cost);
  const total = timeFor(b, 1);
  S.upg = { slot: i, b, target: 1, end: now() + total, total };
  closeModal(); renderAll(); save();
}

function startTrain(type) {
  const t = TROOPS[type];
  if (S.training || lvOf('barracks') < 1) return;
  if (t.req && lvOf('barracks') < t.req) return;
  const cost = {}; for (const r in t.cost) cost[r] = t.cost[r] * M.batch;
  if (!canPay(cost) || S.survivors < M.batch) { toast('资源或幸存者不足', 'bad'); return; }
  pay(cost);
  S.survivors -= M.batch;
  const total = t.time * M.batch * 1000;
  S.training = { type, count: M.batch, end: now() + total, total };
  closeModal(); renderAll(); save();
}

function doRecruit() {
  if (lvOf('altar') < 1 || S.tokens < 1) return;
  S.tokens--;
  S.stats.recruits++;
  const r = Math.random();
  const rar = r < .10 ? 'SSR' : r < .40 ? 'SR' : 'R';
  const pool = HEROES.filter(h => h.rar === rar);
  const d = pool[Math.floor(Math.random() * pool.length)];
  const owned = heroById(d.id);
  if (owned) { S.xp += DUPE_XP[rar]; S.legends.dust+=5; }
  else S.heroes.push({ id: d.id, lv: 1 });
  M.hero = d.id;
  chime(rar === 'SSR' ? 659 : 330, 1.6);
  let h = `<div class="reveal-hero ${rar}">${portrait(d)}<div class="unveil" aria-hidden="true"></div><b>${rar}　${owned ? '重逢' : '新英雄加入'}</b>
    <h2>${d.name}</h2><p>${owned ? `转化为 ${DUPE_XP[rar]} 经验 · 星砂 +5` : `攻击 +${d.atk}%　减伤 +${d.def}%　负重 +${d.hp}%`}</p></div>`;
  h += '<div class="mactions"><button class="btn" data-act="closeModal">收下</button>' +
    (S.tokens > 0 ? '<button class="btn gold" data-act="recruit">再招募 ×1</button>' : '') + '</div>';
  openModal(h);
  renderAll(); save();
}

function dispatch(i, kind) {
  const t = S.world[i];
  if (!t || t.type === 'empty' || t.type === 'city') { toast('目标已消失', 'bad'); closeModal(); return; }
  if (S.marches.length >= maxMarches()) { toast('行军队列已满', 'bad'); return; }
  const troops = {};
  let n = 0;
  for (const k in TROOPS) {
    const inp = $('#mt_' + k);
    const v = Math.max(0, Math.min(S.troops[k], Math.floor(Number(inp.value) || 0)));
    troops[k] = v; n += v;
  }
  if (n < 1) { toast('至少派遣 1 名士兵', 'bad'); return; }
  const heroId = $('#mhero').value || null;
  for (const k in troops) S.troops[k] -= troops[k];
  const travel = travelTime(i);
  const workTime = kind === 'gather' ? (15 + t.lv * 5) * 1000 : 12000;
  S.marches.push({ id: 'm' + now() + Math.floor(Math.random() * 999), tile: i, kind, troops, heroId, phase: 'out', tEnd: now() + travel, phaseTotal: travel, travel, workTime, loot: null });
  closeModal();
  S.view = 'world'; S.realm.tab='wilds';
  toast('🚩 部队已出发', 'good');
  renderAll(); save();
}

function speedup(q, id) {
  if (S.speedups < 1) return;
  let target = null;
  if (q === 'upg') target = S.upg;
  else if (q === 'training') target = S.training;
  else if (q === 'heal') target = S.heal;
  else if (q === 'march') target = S.marches.find(m => m.id === id);
  if (!target) return;
  S.speedups--;
  if (target.tEnd !== undefined) target.tEnd -= 60000; else target.end -= 60000;
  toast('⏩ 加速 60 秒', 'gold');
  tickQueues(now());
  renderAll(); save();
}

function claimQuest() {
  if (S.quest >= QUESTS.length) return;
  const q = QUESTS[S.quest];
  if (!q.check(S)) return;
  applyReward(q.reward);
  S.frontier.coins += 15;
  S.quest++;
  toast('任务完成：' + q.name + ' · 霜币 +15', 'gold');
  if (S.quest===QUESTS.length || chapterOf(S.quest-1)!==currentChapter()) finishChapter(chapterOf(S.quest-1));
  renderAll(); save();
}

let resetArmed = false;
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  chime(act === 'begin' ? 110 : 440, act === 'begin' ? 2 : .16);
  switch (act) {
    case 'legend': legendAction(el.dataset); break;
    case 'archive': archiveAction(el.dataset.op); break;
    case 'realm': realmAction(el.dataset); break;
    case 'panorama': M.panorama=!M.panorama; renderAll(); break;
    case 'dispatchNote': answerDispatch(el.dataset.id); break;
    case 'civic': civicAction(el.dataset); break;
    case 'trail': trailAction(el.dataset); break;
    case 'preview': previewGoods(el.dataset.id); break;
    case 'market': marketAction(el.dataset); break;
    case 'missionTab': M.guild = el.dataset.id==='guild'; M.honors=el.dataset.id==='honors'; M.chapter=null; renderAll(); break;
    case 'contract': collectContract(Number(el.dataset.id)); break;
    case 'begin': $('#intro').hidden = true; startHook(); break;
    case 'forecast': openForecast(); break;
    case 'prepare': prepareWeather(el.dataset.plan); break;
    case 'nav': M.panorama=false; S.view = el.dataset.view; if(S.view==='world'&&!el.classList.contains('navbtn')) S.realm.tab='wilds'; renderAll(); break;
    case 'gotoQuests': M.chapter=null; M.honors=false; M.guild = S.quest>=QUESTS.length; S.view = 'quests'; renderAll(); break;
    case 'settings': resetArmed = false; openSettings(); break;
    case 'closeModal': closeModal(); break;
    case 'backdrop': if (e.target === el) closeModal(); break;
    case 'slot': {
      const i = Number(el.dataset.i);
      if (SLOT_UNLOCK[i] > furnaceLv()) { toast('🔒 熔炉之心 ' + SLOT_UNLOCK[i] + ' 级解锁', 'bad'); break; }
      openBuilding(i);
      break;
    }
    case 'build': startBuild(Number(el.dataset.i), el.dataset.b); break;
    case 'upgrade': startUpgrade(Number(el.dataset.i)); break;
    case 'batch': M.batch = Number(el.dataset.n); openBuilding(S.slots.findIndex(x => x && x.b === 'barracks')); break;
    case 'train': startTrain(el.dataset.type); break;
    case 'heal': {
      const w = totalWounded();
      if (!w || S.heal) break;
      const cost = { food: w * 8 };
      if (!canPay(cost)) break;
      pay(cost);
      const total = Math.max(10, w * 2) * 1000;
      S.heal = { end: now() + total, total };
      closeModal(); renderAll(); save();
      break;
    }
    case 'inspectHero':
      M.hero = el.dataset.id;
      renderAll();
      $('.candidate[aria-pressed=true]').focus({preventScroll:true});
      break;
    case 'recruit': doRecruit(); break;
    case 'heroUp': {
      const h = heroById(el.dataset.id);
      if (!h) break;
      const cost = h.lv * 120;
      if (S.xp < cost) break;
      S.xp -= cost; h.lv++;
      toast(heroDef(h.id).icon + ' ' + heroDef(h.id).name + ' 升至 ' + h.lv + ' 级', 'good');
      renderAll(); save();
      break;
    }
    case 'filterMap': M.filter = el.dataset.filter; renderAll(); break;
    case 'tile': openTile(Number(el.dataset.i)); break;
    case 'marchOpen': openMarch(Number(el.dataset.i), el.dataset.kind); break;
    case 'fillAll': {
      for (const k in TROOPS) { const inp = $('#mt_' + k); if (inp) inp.value = S.troops[k]; }
      break;
    }
    case 'dispatch': dispatch(Number(el.dataset.i), el.dataset.kind); break;
    case 'recall': {
      const m = S.marches.find(x => x.id === el.dataset.id);
      if (m && m.phase !== 'back') {
        for (const k in m.troops) S.troops[k] += m.troops[k];
        S.marches = S.marches.filter(x => x.id !== m.id);
        toast('部队已召回');
        renderAll(); save();
      }
      break;
    }
    case 'speedup': speedup(el.dataset.q, el.dataset.id); break;
    case 'report': {
      const r = S.reports.find(x => String(x.time) === el.dataset.id);
      if (r) openReport(r);
      break;
    }
    case 'claim': claimQuest(); break;
    case 'reset': {
      if (!resetArmed) { resetArmed = true; el.textContent = '⚠️ 再次点击确认重置'; break; }
      wiping = true;
      localStorage.removeItem(SAVE_KEY);
      location.reload();
      break;
    }
    case 'skipHook': finishHook(true); break;
    case 'hookEnter': finishHook(false); break;
  }
});

/* ================= 开场小游戏 ================= */
const H = { on: false };
function startHook() {
  const wrap = $('#hook');
  wrap.hidden = false;
  const cv = $('#hookcv');
  const ctx = cv.getContext('2d');
  const resize = () => {
    for (const item of [...(H.wolves || []), ...(H.shots || [])]) {
      item.x *= innerWidth / cv.width;
      item.y *= innerHeight / cv.height;
    }
    cv.width = innerWidth;
    cv.height = innerHeight;
  };
  const listeners = new AbortController();
  H.listeners = listeners;
  resize();
  window.addEventListener('resize', resize, { signal: listeners.signal });
  Object.assign(H, {
    on: true, t: 35, hp: 12, kills: 0, wolves: [], shots: [], parts: [],
    spawnT: 0, last: performance.now(), flash: 0, over: false,
  });
  const fire = () => ({ x: Math.max(55, cv.width * .1), y: cv.height * .59 });

  cv.addEventListener('pointerdown', ev => {
    if (H.over) return;
    const f = fire();
    const dx = ev.clientX - f.x, dy = ev.clientY - f.y;
    const len = Math.hypot(dx, dy) || 1;
    H.shots.push({ x: f.x, y: f.y, vx: dx / len * 640, vy: dy / len * 640 });
  }, { signal: listeners.signal });
  window.addEventListener('keydown', ev => {
    if (!H.on || H.over || ev.code !== 'Space' || ev.target.closest('button')) return;
    ev.preventDefault();
    const f = fire();
    let best = null, bd = 1e9;
    for (const w of H.wolves) { const d = Math.hypot(w.x - f.x, w.y - f.y); if (d < bd) { bd = d; best = w; } }
    if (best) {
      const dx = best.x - f.x, dy = best.y - f.y, len = Math.hypot(dx, dy) || 1;
      H.shots.push({ x: f.x, y: f.y, vx: dx / len * 640, vy: dy / len * 640 });
    }
  }, { signal: listeners.signal });

  function frame(ts) {
    if (!H.on) return;
    const dt = Math.min(.05, (ts - H.last) / 1000);
    H.last = ts;
    const W = cv.width, Hh = cv.height, f = fire();
    if (!H.over) {
      H.t -= dt;
      H.spawnT -= dt;
      if (H.spawnT <= 0) {
        H.spawnT = Math.max(.8, 1.6 - (35 - H.t) * .022);
        const depth = Math.random();
        H.wolves.push({ x: W + 30, y: Hh * (.53 + depth * .29), v: 40 + Math.random() * 35 + (35 - H.t) * 1.2,
          stride: Math.random(), size: .85 + depth * .22, lead: Math.random() < .5 });
      }
      for (const w of H.wolves) advanceWolf(w, dt);
      for (const s of H.shots) { s.x += s.vx * dt; s.y += s.vy * dt; }
      H.shots = H.shots.filter(s => s.x > -20 && s.x < W + 20 && s.y > -20 && s.y < Hh + 20);
      for (const s of H.shots) {
        for (const w of H.wolves) {
          if (w.dead) continue;
          if (Math.hypot(s.x - w.x, s.y - w.y) < 34) {
            w.dead = true; H.kills++; chime(164);
            for (let i = 0; i < 8; i++) H.parts.push({ x: w.x, y: w.y, vx: (Math.random() - .5) * 160, vy: (Math.random() - .5) * 160, t: .5 });
            break;
          }
        }
      }
      H.shots = H.shots.filter(s => !s.dead);
      for (const w of H.wolves) {
        if (!w.dead && w.x < f.x + 34) { w.dead = true; H.hp--; H.flash = .35; }
      }
      H.wolves = H.wolves.filter(w => !w.dead);
      for (const p of H.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }
      H.parts = H.parts.filter(p => p.t > 0);
      H.flash = Math.max(0, H.flash - dt);
      if (H.t <= 0 || H.hp <= 0) endHook();
    }
    // draw
    ctx.clearRect(0, 0, W, Hh);
    paintCamp(ctx, f, ts);
    H.wolves.sort((a,b) => a.y - b.y);
    for (const w of H.wolves) paintWolf(ctx, w);
    ctx.fillStyle = '#ffd166';
    for (const s of H.shots) { ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, 6.28); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,160,80,.8)';
    for (const p of H.parts) { ctx.fillRect(p.x, p.y, 3, 3); }
    if (H.flash > 0) { ctx.fillStyle = 'rgba(255,60,60,' + H.flash * .5 + ')'; ctx.fillRect(0, 0, W, Hh); }
    $('#hooktime').textContent = '黎明  00:' + String(Math.max(0, Math.ceil(H.t))).padStart(2,'0');
    $('#hookhp').textContent = '篝火  ' + Math.max(0, H.hp) + ' / 12';
    $('#hookkills').textContent = '击退  ' + H.kills;
    if (!H.over) requestAnimationFrame(frame);
    else listeners.abort();
  }
  requestAnimationFrame(frame);
}

function endHook() {
  H.over = true;
  $('#hookskip').style.display = 'none';
  const survived = H.hp > 0;
  const rescued = survived ? 5 + Math.min(9, H.kills) : 8 + Math.min(4, H.kills);
  H.result = { rescued, kills: H.kills, survived };
  $('#hookresult').hidden = false;
  $('#hookresult').innerHTML =
    '<h2>' + (survived ? '🌅 黎明到来，篝火未熄' : '🌫️ 篝火将熄，但幸存者仍在') + '</h2>' +
    '<div class="rstats">击退狼群 <b>' + H.kills + '</b> 只<br>获救幸存者 <b>' + rescued + '</b> 名<br>获得物资 <b>🌲' + (150 + H.kills * 15) + ' 🍖' + (120 + H.kills * 12) + '</b></div>' +
    '<button class="btn fire" data-act="hookEnter" style="font-size:15px;padding:12px 30px">🏰 建立避难所</button>';
}

function finishHook(skipped) {
  H.listeners?.abort();
  if (!skipped && H.result) {
    S.survivors = Math.min(survivorCap(), H.result.rescued);
    gainRes({ wood: 150 + H.result.kills * 15, food: 120 + H.result.kills * 12 });
  }
  S.hookDone = true;
  $('#intro').hidden = true;
  $('#app').hidden = false;
  $('#topbar').append(controls);
  H.on = false;
  $('#hook').hidden = true;
  $('#hookresult').hidden = true;
  save();
  renderAll();
  toast('熔炉已点燃，避难所建立', 'gold');
}

/* ================= 启动 ================= */
function makeSnow() {
  const box = $('#snow');
  for (let i = 0; i < 115; i++) {
    const f = document.createElement('span');
    f.className = i < 25 ? 'ember' : 'flake';
    f.style.left = Math.random() * 100 + 'vw';
    f.style.width = (1 + Math.random() ** 3 * 4) + 'px';
    f.style.animationDuration = (4 + Math.random() * 11) + 's';
    f.style.animationDelay = (-Math.random() * 15) + 's';
    box.appendChild(f);
  }
}

function init() {
  S = load() || newGame();
  makeSnow();
  if (S.hookDone) {
    $('#app').hidden = false;
    $('#topbar').append(controls);
    applyOffline();
    renderAll();
  } else $('#intro').hidden = false;
  setInterval(() => { if (S.hookDone) { logicTick(1); renderAll(); } }, 1000);
  setInterval(save, 5000);
  window.addEventListener('beforeunload', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
}
init();
