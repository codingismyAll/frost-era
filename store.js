'use strict';

const skins = {
  aila: { name:'白昼女王', price:140, story:'极夜结束的第一束光，落在她的王冠上。' },
  brok: { name:'赤焰铸师', price:180, story:'他把第一座熔炉的铜片，铸进了衣领。' },
  kaya: { name:'极光之羽', price:110, story:'她说每一片蓝羽，都指向一条回家的路。' },
  rena: { name:'绯红舰长', price:220, story:'舰队已沉入冰海，北辰号的旗帜仍在飘扬。' },
};
const goods = {
  kit: { name:'急救包', price:18, story:'远征时使用，恢复 4 点体力，不超过上限。', count:()=>S.frontier.kit, add:()=>S.frontier.kit++ },
  dial: { name:'黄铜罗盘', price:12, story:'远征时使用，重新勘测两条路线，不消耗体力。', count:()=>S.frontier.dial, add:()=>S.frontier.dial++ },
  clock: { name:'流金沙漏', price:25, story:'获得 1 次加速，建造、训练或行军减少 60 秒。上限 20。', count:()=>S.speedups, add:()=>S.speedups++, cap:20 },
  warrant: { name:'英雄招募令', price:40, story:'在英雄祭坛随机招募 1 次。熔炉 2 级后可建造祭坛。', count:()=>S.tokens, add:()=>S.tokens++ },
};

const commissions = [
  { title:'炉火守望', icon:'flame', view:'city', goal:'建造、升级建筑或度过寒潮', events:['build','weather'] },
  { title:'雪原运输', icon:'package', view:'world', goal:'从世界地图带回战利品', events:['haul'] },
  { title:'先遣小队', icon:'footprints', view:'expedition', goal:'走过远征路段，通关另计 3 段', events:['step','finish'] },
];

function questPrizes(reward) {
  const parts = Object.entries(reward.res || {}).map(([k,v])=>RES[k].name+' '+v);
  for (const [k,label] of Object.entries({tokens:'招募令',speedups:'加速',xp:'经验',survivors:'幸存者'})) {
    if (reward[k]) parts.push(label+' '+reward[k]);
  }
  return [...parts,'霜币 15'].join(' · ');
}

function renown() { return S.frontier.contracts.reduce((total,c)=>total+c.done,0); }
function quota(i) { return (1+S.frontier.contracts[i].done%3) * (i===2 ? 5 : 1); }
function contractReady() { return S.frontier.contracts.some((c,i)=>c.progress>=quota(i)); }
function progressContract(event) {
  dailyEvent(event);
  civicProgress(event);
  const i = commissions.findIndex(c=>c.events.includes(event));
  if (i<0) return;
  const c = S.frontier.contracts[i];
  c.progress = Math.min(quota(i),c.progress+(event==='finish'?3:1));
}
function collectContract(i) {
  const f=S.frontier, c=f.contracts[i];
  if (!c || c.progress<quota(i)) return;
  const pay = 20 + 10*(c.done%3);
  f.coins += pay;
  c.progress=0;
  c.done++;
  const bonus = renown()%3===0;
  if (bonus) { f.dial++; f.kit++; }
  toast(`声望 +1 · 霜币 +${pay}${bonus?' · 急救包与罗盘各 +1':''}`,'gold');
  save(); renderAll();
}

function renderGuild() {
  const score=renown();
  return `<section class="guild"><div class="guild-banner"><span>北境公会　/　声望 ${score}</span>
    <h2>${['见习向导','雪线行者','极地领航员','北境守望者','冰原传奇'][Math.min(4,Math.floor(score/3))]}</h2>
    <small>再完成 ${3-score%3} 项委托，获得急救包和罗盘各一件</small></div>
    ${commissions.map((task,i)=>{
      const c=S.frontier.contracts[i], need=quota(i), ready=c.progress>=need;
      return `<div class="contract">${trailIcon(task.icon)}<div><strong>${task.title}　${c.progress}/${need}</strong><small>${task.goal}</small>
        <div class="vital"><i style="width:${100*c.progress/need}%"></i></div></div>
        <div><small class="gold">霜币 +${20+10*(c.done%3)}</small>${ready?`<button class="btn gold sm" data-act="contract" data-id="${i}">领取</button>`:`<button class="btn ghost sm" data-act="nav" data-view="${task.view}">前往</button>`}</div></div>`;
    }).join('')}</section>`;
}

function wallet() {
  return `<button class="wallet" data-act="market" data-op="income" title="霜币来源"><img src="assets/coins.svg" alt="霜币">${S.frontier.coins} 霜币</button>`;
}

function renderStore() {
  const f = S.frontier;
  const tab = M.shop || 'fashion';
  const items = tab === 'supplies' ? goods : skins;
  const cards = Object.entries(items).map(([id,item]) => {
    const skin = !!skins[id];
    if (tab === 'owned' && !f.skins.includes(id)) return '';
    const label = skin ? heroDef(id).name.split('·')[1] : `持有 ${item.count()}`;
    const price = f.equipped[id] ? '已穿戴' : f.skins.includes(id) ? '已拥有' : `<img src="assets/coins.svg" alt="霜币"> ${item.price}`;
    return `<button class="goods" data-act="preview" data-id="${id}">
      <img class="art" src="assets/${id}${skin?'-alt':''}.webp" alt="">
      <span><small>${label}</small><strong>${item.name}</strong><b>${price}</b></span>
    </button>`;
  }).join('');
  return `<section class="frontier market"><header><h2>北境商会</h2>${wallet()}</header>
    <div class="switches">${Object.entries({fashion:'英雄时装',city:'城建外观',supplies:'物资补给',owned:'我的衣橱'}).map(([id,name])=>`<button data-act="market" data-op="tab" data-id="${id}" aria-pressed="${tab===id}">${name}</button>`).join('')}</div>
    ${tab==='city'?renderThemes():`<div class="shelves">${cards || '<p>衣橱还是空的。<button class="gold" data-act="market" data-op="tab" data-id="fashion">浏览时装</button></p>'}</div>`}
    <div class="market-foot"><span>${tab==='supplies'?'补给直接加入库存':tab==='city'?'城市主题与建筑装饰可同时使用':'时装仅改变外观，不解锁英雄或增加属性'}</span><button data-act="nav" data-view="expedition">远征赚霜币 ›</button></div></section>`;
}

function previewGoods(id, original=false) {
  const f = S.frontier, skin = skins[id], item = skin || goods[id];
  const owned = f.skins.includes(id), full = !skin && item.count() >= item.cap;
  const blocked = full || (!owned && f.coins < item.price);
  const button = owned ? (f.equipped[id] ? '换回原装' : '穿戴时装') : full ? '库存已满' : blocked ? `还差 ${item.price-f.coins} 霜币` : `确认购买 · ${item.price} 霜币`;
  openModal(`<section class="fitting">
    <img class="art" src="assets/${id}${skin&&!original?'-alt':''}.webp" alt="${original?'原装':item.name}">
    ${skin ? `<button class="compare" data-act="market" data-op="compare" data-id="${id}" data-original="${!original}">${original?'查看时装':'对比原装'}</button>` : ''}
    <small>${skin ? heroDef(id).name + (heroById(id)?'':' · 尚未招募') : '持有 '+item.count()}</small>
    <h2>${item.name}</h2><p>${item.story}</p>
    ${skin ? '<p>仅改变外观，不含英雄。</p>' : ''}
    ${owned?'':`<div class="balance">余额 ${f.coins} 霜币　${blocked?'售价 '+item.price:'购买后剩余 '+(f.coins-item.price)}</div>`}
    <div class="mactions"><button class="btn ghost" data-act="closeModal">取消</button>
    <button class="btn gold" data-act="market" data-op="${owned?'wear':'buy'}" data-id="${id}" ${blocked?'disabled':''}>${button}</button></div></section>`);
}

function marketAction({op,id,original}) {
  const f = S.frontier, item = skins[id] || goods[id];
  if (op === 'income') {
    openModal(`<h3>霜币账本</h3><div class="mrow">当前余额<b class="gold">${f.coins}</b></div>
      <div class="mrow">主线任务<span>每环 +15</span></div><div class="mrow">带回世界战利品<span>每次 +5</span></div>
      <div class="mrow">北境公会委托<span>每次 +20 至 +40</span></div>
      <div class="mrow">北境远征<span>沿途收益与结局奖励</span></div><p class="ledger">初始赠送 60 霜币。仅在本地存档中使用，不涉及真实付款。</p>`);
    return;
  }
  if (op === 'compare') return previewGoods(id,original==='true');
  if (op === 'tab') { M.shop = id; renderAll(); return; }
  if (op === 'buy') {
    if (!item || f.coins < item.price || f.skins.includes(id) || (goods[id] && item.count() >= item.cap)) return;
    f.coins -= item.price;
    if (skins[id]) { f.skins.push(id); f.equipped[id] = true; }
    else item.add();
    toast(`${item.name} · ${skins[id]?'已购买并穿戴':'已入库'}`, 'gold');
    chime(660,.8);
  } else if (op === 'wear' && f.skins.includes(id)) {
    f.equipped[id] = !f.equipped[id];
    toast(f.equipped[id] ? '已穿戴 · '+item.name : '已换回原装','good');
  } else return;
  closeModal(); save(); renderAll();
}
