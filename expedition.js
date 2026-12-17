'use strict';

const regions = [
  { name:'白昼山口', art:'pass', length:7, story:'失联的先遣队在雪线上点起三堆火。山口另一侧，一台电报机仍在呼叫。',
    endings:[['雪线以北','你在鞍部立起路标。下一支队伍终于有路可循。'],['最后一盏灯','守灯人背着女儿走进城门。那三堆火，是她用浸油的旧信点燃的。'],['来自海上的电报','你拼出了完整的呼号。发报机不在山顶，而在冰海里一艘沉默了三十年的船上。']] },
  { name:'沉船冰海', art:'wreck', length:9, story:'北辰号被冰层抬出海面。船底传来敲击声，海图室却在缓慢进水。',
    endings:[['潮水退去','冰层合拢之前，你带回一枚刻有铁路线的黄铜铭牌。'],['甲板下的歌声','船舱里的人排成一列，哼着老水手的歌。最后一个孩子也踏上了冰岸。'],['未寄出的航海志','船长用最后一页记录了极光列车的时刻。它的终点是一座没有名字的天文台。']] },
  { name:'极光铁道', art:'rail', length:11, story:'冻土之上，末班列车正驶向天文台。有人在沿途车站求救，也有人想知道极夜的真相。',
    endings:[['破晓之前','你重启了天文台。第一束光越过冰川，照亮了回城的铁轨。'],['无人留下','最后一节车厢挤满了人。你放弃带走仪器，把每一个座位都留给了归乡者。'],['星火纪元','镜片依序归位，穹顶映出冰层下的地热带。城市第一次拥有了熔炉之外的未来。']] },
];
const encounters = [
  { id:'rescue', icon:'heart', names:['背风坡的呼救','失温的信差','失散的勘探员'], cost:2, coins:6, benefit:'救援 +1' },
  { id:'clue', icon:'book-open', names:['雪下的航行日志','译读旧电文','回收星图残片'], cost:2, coins:6, benefit:'线索 +1' },
  { id:'camp', icon:'flame', names:['温泉裂隙','炉火未熄的驿站','背风营地'], cost:-3, coins:0, benefit:'休整' },
  { id:'trail', icon:'footprints', names:['沿着旧脚印','绕过薄冰','翻越缓坡'], cost:1, coins:4, benefit:'稳步前行' },
  { id:'vault', icon:'coins', names:['商队遗箱','深埋的保险柜','矿场金库'], cost:3, coins:21, benefit:'满载而归' },
  { id:'rift', icon:'wind', names:['风暴中的物资舱','浮冰上的木箱','摇晃的吊桥'], cost:1, coins:16, benefit:'有坠落风险' },
];
const perks = {
  tent:['保温帐篷','立即恢复 4 体力，体力上限 +2','house'],
  rope:['登山绳','此后险路不再额外损失体力','shield-check'],
  lamp:['引路灯','救援和线索的体力消耗各减 1','flame'],
  pouch:['商队徽章','之后每段路额外获得 4 霜币','coins'],
  tea:['热茶壶','每完成两段路恢复 1 体力','heart'],
};

const landmarks = [
  ['松林里的红围巾','山脊测绘桩','松枝搭成的雪屋','穿过雪松林','遗落的邮车','结冰的吊桥'],
  ['货舱里的敲击声','船长的密码本','锅炉房的余温','沿龙骨前行','打捞沉箱','碎裂的舷梯'],
  ['末班车的乘客','被撕下的时刻表','守桥人的火炉','穿过旧隧道','行李车厢','断轨上的货车'],
];

function newFrontier() {
  return { coins:60, kit:1, dial:1, equipped:{}, skins:[], wins:[0,0,0], best:[0,0,0], journal:[], run:null, result:null,
    contracts: [0,1,2].map(()=>({done:0,progress:0})) };
}

function pick(list) { return list[Math.floor(Math.random()*list.length)]; }
function maxEnergy(r) { return r.max + (r.perks.includes('tent') ? 2 : 0); }
function trailIcon(name) { return `<img src="assets/${name}.svg" alt="">`; }
function routeUnlocked(i) { return i===0 || S.frontier.wins[i-1]>0; }

// Store the actual fork, including its hidden hazard roll, so reloads cannot reroll it.
function drawFork(r, reroll=false) {
  const old = reroll ? r.options.map(x=>x.id) : [];
  const pool = encounters.filter(e=>!old.includes(e.id) && !(e.id==='camp' && (r.hp===maxEnergy(r) || r.step<r.restUntil)));
  const lead = pool.find(e=>e.id === ((r.step+r.zone)%2 ? 'clue' : 'rescue')) || pick(pool);
  const other = pool.filter(e=>e!==lead);
  const rescueCamp = !r.hard && r.hp<=4 && (r.zone===0 || Math.random()<.45);
  const second = (rescueCamp && other.find(e=>e.id==='camp')) || pick(other);
  r.options = [lead,second].map(e=>{
    const gale = r.hard && r.step%3===2 && e.id!=='camp';
    const cost = e.cost + (gale?1:0) - (r.perks.includes('lamp') && ['clue','rescue'].includes(e.id) ? 1 : 0);
    const risk = e.id==='rift' && !r.perks.includes('rope');
    const name = Math.random()<.5 ? landmarks[r.zone][encounters.indexOf(e)] : pick(e.names);
    return { id:e.id, name, cost, gale, risk, fall:risk && Math.random()<.4,
      coins:e.coins + (r.perks.includes('pouch') ? 4 : 0) };
  });
}

function startTrail(zone, hard) {
  const f = S.frontier;
  if (f.run || !regions[zone] || !routeUnlocked(zone) || (hard && !f.wins[zone])) return;
  const max = 12 + Math.min(3,Math.floor(f.journal.length/2)) + Math.min(2,Math.floor(furnaceLv()/2)) + science('camp') - (hard?4:0);
  const r = f.run = { zone, hard, hp:max, max, step:0, coins:0, rescue:0, clue:0, perks:[], offers:[], items:0, restUntil:0, log:'队伍整装出发。救援或线索达到 3 可解锁特殊结局。' };
  f.result = null;
  drawFork(r);
}

function takePath(r,index) {
  const choice = r.options[index];
  if (!choice || r.offers.length || r.step>=regions[r.zone].length) return;
  const loss = choice.cost + (choice.fall ? 3 : 0);
  r.hp = Math.min(maxEnergy(r), Math.max(0,r.hp-loss));
  r.step++;
  r.options = [];
  if (!r.hp) return settleTrail('lost');
  if (choice.id==='camp') r.restUntil=r.step+(r.hard?2:1);
  if (r.perks.includes('tea') && r.step%2===0) r.hp = Math.min(maxEnergy(r),r.hp+1);
  if (choice.id==='rescue' || choice.id==='clue') r[choice.id]++;
  progressContract('step');
  r.coins += choice.coins;
  r.log = choice.name + (choice.fall?' · 踩空，额外损失 3 体力':' · 已通过') + (choice.coins?` · 霜币 +${choice.coins}`:'');
  if (r.step===regions[r.zone].length) return;
  if (r.step%3===0) {
    if (r.step===3) r.relay = makeRelay();
    const pool = Object.keys(perks).filter(k=>!r.perks.includes(k));
    const first = pick(pool);
    r.offers = [first,pick(pool.filter(k=>k!==first))];
  } else drawFork(r);
}

function endingAvailable(r,i) {
  return i===0 || (i===1 && r.rescue>=3) || (i===2 && r.clue>=3);
}

function settleTrail(outcome, ending=0) {
  const f = S.frontier, r = f.run, region = regions[r.zone];
  const win = outcome==='win', key = `${r.zone}:${ending}`;
  const fresh = win && !f.journal.includes(key);
  let coins = outcome==='lost' ? Math.floor(r.coins/4) : r.coins;
  if (win) {
    if (r.step!==region.length || !endingAvailable(r,ending)) return;
    coins += 20 + 15*r.zone + (fresh?25:0);
    if (r.hard) coins = Math.floor(coins*1.5);
    if (fresh) f.journal.push(key);
    f.wins[r.zone]++;
    progressContract('finish');
    f.best[r.zone] = Math.max(f.best[r.zone],coins);
    applyReward({xp:40*(r.zone+1),survivors:r.rescue});
  }
  f.coins += coins;
  f.result = { outcome, ending, fresh, coins, zone:r.zone, step:r.step, hard:r.hard, dispatch:r.dispatch };
  f.run = null;
  chime(win?523:147,1.6);
}

function trailAction({op,id}) {
  const f = S.frontier, r = f.run;
  if (op==='journal') return openJournal();
  if (op==='start') startTrail(Number(id),false);
  else if (op==='hard') startTrail(Number(id),true);
  else if (op==='again') f.result=null;
  else if (!r) return;
  else if (op==='relay' && r.offers.length && r.relay) return openRelay(r);
  else if (op==='rotate' && r.offers.length && r.relay) return rotateRelay(r,Number(id));
  else if (op==='path') takePath(r,Number(id));
  else if (op==='perk' && r.offers.includes(id)) {
    delete r.relay;
    r.perks.push(id);
    if (id==='tent') r.hp = Math.min(maxEnergy(r),r.hp+4);
    r.offers=[];
    r.log = '已装备 · '+perks[id][0];
    drawFork(r);
  } else if (op==='use' && r.options.length && r.items<2 && ['kit','dial'].includes(id) && f[id]>0) {
    if (id==='kit') {
      if (r.hp>=maxEnergy(r)) return;
      r.hp=Math.min(maxEnergy(r),r.hp+4);
    } else drawFork(r,true);
    f[id]--; r.items++;
    r.log = '已使用 · '+goods[id].name;
  } else if (op==='finish') settleTrail('win',Number(id));
  else if (op==='leave') {
    return openModal(`<h3>提前返城？</h3><p class="ledger">带回 ${r.coins} 霜币。本次远征结束，不解锁结局。</p><div class="mactions"><button class="btn ghost" data-act="closeModal">继续远征</button><button class="btn gold" data-act="trail" data-op="return">确认返城</button></div>`);
  } else if (op==='return') { closeModal(); settleTrail('return'); }
  else return;
  save(); renderAll(); $('#view').scrollTop=0;
}

function openJournal() {
  const f = S.frontier;
  openModal(`<h3>北境手记　${f.journal.length} / 9</h3><p class="ledger">每收录两个不同结局，初始体力 +1，最多 +3。熔炉达到 2 级和 4 级时，初始体力各 +1。</p>`+
    regions.map((region,i)=>`<h4 class="gold">${region.name} · 通关 ${f.wins[i]} 次 · 最高 ${f.best[i]} 霜币</h4>`+region.endings.map(([name,text],j)=>{
      const found=f.journal.includes(`${i}:${j}`);
      return `<details class="entry"><summary>${found?name:'未收录 · '+['抵达终点','救援 3 人','收集 3 条线索'][j]}</summary>${found?text:'抵达终点时选择对应结局。'}</details>`;
    }).join('')).join(''));
}

function renderExpedition() {
  const f=S.frontier;
  const heading = `<header><h2>北境远征</h2><button class="journal" data-act="trail" data-op="journal" title="北境手记">${trailIcon('book-open')}${f.journal.length}/9</button>${wallet()}</header>`;
  if (f.run || f.result) return `<section class="frontier">${heading}${f.run ? renderRun(f.run) : renderOutcome(f.result)}</section>`;
  return `<section class="frontier">${heading}<div class="destinations">${regions.map((region,i)=>{
    const locked = !routeUnlocked(i);
    return `<article style="--scene:url(assets/${region.art}.webp)"><small>0${i+1}　/　${region.length} 段路程</small>
      <h3>${region.name}</h3><p>${region.story}</p>
      <div class="depart"><button class="btn gold" data-act="trail" data-op="start" data-id="${i}" ${locked?'disabled':''}>${locked?'通关'+regions[i-1].name+'解锁':'出发'}</button>
      ${f.wins[i]?`<button class="btn ghost" data-act="trail" data-op="hard" data-id="${i}">极夜 ×1.5</button>`:''}</div></article>`;
  }).join('')}</div><div class="market-foot"><span>${f.wins.some(Boolean)?'极夜：初始体力 −4，通关霜币 ×1.5':'首次收录每个结局，额外获得 25 霜币'}</span><button data-act="nav" data-view="store">补给商店 ›</button></div></section>`;
}

function renderRun(r) {
  const zone=regions[r.zone], end=r.step===zone.length;
  let choices;
  if (end) {
    choices=zone.endings.map(([name],i)=>`<button class="fork" data-act="trail" data-op="finish" data-id="${i}" ${endingAvailable(r,i)?'':'disabled'}>${trailIcon('flag')}<span>${name}<small>${['返回营地','救援 3 人','收集 3 条线索'][i]}</small></span>${S.frontier.journal.includes(`${r.zone}:${i}`)?'已收录':'新结局'}</button>`).join('');
  } else if (r.offers.length) {
    choices=r.offers.map(k=>`<button class="fork" data-act="trail" data-op="perk" data-id="${k}">${trailIcon(perks[k][2])}<span>${perks[k][0]}<small>${perks[k][1]}</small></span></button>`).join('');
  } else {
    choices=r.options.map((c,i)=>{
      const event=encounters.find(e=>e.id===c.id);
      const benefit=c.risk?'40% 额外消耗 3 体力':c.id==='rift'?'登山绳保护':event.benefit;
      const risk=(c.gale?'含风暴消耗 1 · ':'')+benefit;
      return `<button class="fork" data-act="trail" data-op="path" data-id="${i}">${trailIcon(event.icon)}<span>${c.name}<small>${risk}${c.coins?' · '+c.coins+' 霜币':''}</small></span><b class="${c.cost>=r.hp?'bad':c.cost<0?'good':''}">${c.cost>=r.hp?'体力耗尽':(c.cost<0?'+':'−')+Math.abs(c.cost)+' 体力'}</b></button>`;
    }).join('');
  }
  const inventory = ['kit','dial'].map(k=>`<button data-act="trail" data-op="use" data-id="${k}" title="${goods[k].story}" ${!S.frontier[k] || r.items>=2 || (k==='kit' && r.hp===maxEnergy(r))?'disabled':''}><img class="art" src="assets/${k}.webp" alt="">${k==='kit'?'恢复 4':'换路线'} ×${S.frontier[k]}</button>`).join('');
  return `<div class="crossing"><section class="trail-art" style="--scene:url(assets/${end?'beacon':zone.art}.webp)"><small>${r.hard?'极夜':'常规'}　/　行程 ${r.step} / ${zone.length}</small><h3>${zone.name}</h3><div class="milestones">${Array.from({length:zone.length},(_,i)=>`<i class="${i<r.step?'passed':''}"></i>`).join('')}</div><p>${r.log}</p></section>
    <section class="decisions"><div class="gauges"><span>体力 <b>${r.hp}/${maxEnergy(r)}</b></span><span>霜币 <b>${r.coins}</b></span><span>救援 <b>${r.rescue}</b></span><span>线索 <b>${r.clue}</b></span></div>
    <div class="vital"><i style="width:${100*r.hp/maxEnergy(r)}%"></i></div>
    ${radioScene(r)}
    ${r.relay?'<button class="relay-link" data-act="trail" data-op="relay">修复电报站　·　线索 +1，体力 +2　›</button>':''}
    <h3>${end?'终点 · 选择结局':r.offers.length?'补给营地 · 选择一件装备':'下一站'}</h3>${choices}
    ${r.perks.length?`<p class="loadout">${r.perks.map(k=>perks[k][0]).join('　·　')}</p>`:''}
    ${r.options.length?`<div class="pack">${inventory}<small>已用 ${r.items}/2</small></div>`:''}
    ${end?'':`<div class="market-foot"><span>体力耗尽仅保留 25% 霜币</span><button data-act="trail" data-op="leave">提前返城 ›</button></div>`}</section></div>`;
}

function renderOutcome(result) {
  const zone=regions[result.zone], win=result.outcome==='win';
  const [title,text]=win ? zone.endings[result.ending] : result.outcome==='lost' ? ['风雪折返','体力耗尽，搜救队带回了四分之一的霜币。'] : ['平安归来','队伍带着沿途的全部霜币回到了避难所。'];
  return `<section class="homecoming" style="--scene:url(assets/${win?'beacon':'storm'}.webp)"><small>${zone.name}　/　第 ${result.step} 站${result.fresh?'　·　新结局':''}</small><h3>${title}</h3><p>${text}</p>
    ${win?radioScene(result,true):''}
    <strong>霜币 +${result.coins}${win?`　英雄经验 +${40*(result.zone+1)}`:''}</strong>
    <div class="depart"><button class="btn gold" data-act="trail" data-op="again">选择路线</button><button class="btn ghost" data-act="nav" data-view="store">前往商会</button></div></section>`;
}

// Clockwise bit order: north, east, south, west. Each piece has exactly two ports.
const turnWire = mask => ((mask << 1) & 15) | (mask >> 3);
function relayPower(board) {
  const powered = new Set();
  let tile=0, entry=8;
  while (board[tile] & entry && !powered.has(tile)) {
    powered.add(tile);
    const exit = board[tile] ^ entry;
    if ((exit===2 && tile%3===2) || (exit===8 && tile%3===0)) break;
    tile += {1:-3,2:1,4:3,8:-1}[exit];
    entry = {1:4,2:8,4:1,8:2}[exit];
  }
  return powered;
}

function makeRelay() {
  const path = pick([[0,1,2,5,4,3,6,7,8],[0,3,6,7,4,1,2,5,8],[0,1,4,3,6,7,8],
    [0,3,4,1,2,5,8],[0,3,4,7,8],[0,1,4,5,8]]);
  const board=Array.from({length:9},()=>pick([5,10,3,6,9,12]));
  const port = { '-3':1, 1:2, 3:4, '-1':8 };
  path.forEach((tile,i)=>{
    const from = i===0 ? 8 : port[path[i-1]-tile];
    const to = tile===8 ? 2 : port[path[i+1]-tile];
    board[tile] = from | to;
  });
  // Scramble backwards so a clockwise solution always fits the move allowance.
  for (let i=0;i<11;i++) {
    const tile=pick(path);
    board[tile]=turnWire(turnWire(turnWire(board[tile])));
  }
  const powered=relayPower(board);
  if (powered.has(8) && (board[8]&2)) board[0]=turnWire(turnWire(turnWire(board[0])));
  return {board, turns:14};
}

function openRelay(r) {
  openModal('<div id="relay"></div>');
  renderRelay(r.relay);
}

function renderRelay({board,turns}) {
  const powered=relayPower(board);
  $('#relay').innerHTML=`<h3>雪线电报站</h3><div class="mrow">电源 → 接收端 <span class="gold">剩余 ${turns} 次旋转</span></div>
    <div class="wires">${board.map((mask,i)=>`<button class="wire ${powered.has(i)?'live':''}" data-act="trail" data-op="rotate" data-id="${i}" title="顺时针旋转" aria-label="第 ${i+1} 格，${['上','右','下','左'].filter((_,d)=>mask & (1<<d)).join('')}，顺时针旋转">${[1,2,4,8].map((bit,d)=>mask&bit?`<i style="transform:rotate(${90*d}deg)"></i>`:'').join('')}</button>`).join('')}</div>
    <p class="ledger">接通奖励　线索 +1 · 体力 +2</p><button class="btn ghost" data-act="closeModal">返回营地</button>`;
}

function rotateRelay(r,i) {
  const relay=r.relay;
  if (!$('#relay') || !relay.board[i] || !relay.turns) return;
  relay.board[i]=turnWire(relay.board[i]);
  relay.turns--;
  const connected=relayPower(relay.board).has(8) && (relay.board[8]&2);
  if (connected || !relay.turns) {
    if (connected) {
      r.clue++;
      r.hp=Math.min(maxEnergy(r),r.hp+2);
      chime(784,1.2);
    }
    r.log=connected?'电报已接通 · 线索 +1，体力恢复':'电源耗尽，信号中断。';
    delete r.relay;
    closeModal(); renderAll();
    toast(r.log,connected?'good':'bad');
  } else {
    renderRelay(relay);
    $(`.wire[data-id="${i}"]`).focus({preventScroll:true});
  }
  save();
}
