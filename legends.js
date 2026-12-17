'use strict';

function localDay() {
  const d=new Date();
  return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
}
function newLegends() {
  return {dust:10,stars:{},skills:{},relics:{},wins:[0,0,0],duel:null,result:null,
    day:localDay(),counts:{},daily:[],medals:[],days:0,owned:[],theme:'original',trim:'original'};
}
function refreshDay() {
  const l=S.legends,day=localDay();
  if(day>l.day) {l.day=day;l.counts={};l.daily=[];}
}
const dailies={step:['踏雪前行','走过远征路段',5],trade:['远方来客','完成贸易',2],trial:['守夜人','赢得试炼',1]};
function dailyEvent(key) {
  if(!dailies[key]) return;
  refreshDay();const counts=S.legends.counts; counts[key]=(counts[key]||0)+1;
}
const badges=[
  ['荒原火种','熔炉达到 2 级',()=>furnaceLv()>=2],['群星初升','任一英雄达到 3 星',()=>Object.values(S.legends.stars).some(n=>n>=3)],
  ['天际线','建立 5 座前哨',()=>postCount()>=5],['不冻港','累计完成 20 次贸易',()=>S.realm.trades>=20],
  ['北境见闻','收录 5 个远征结局',()=>S.frontier.journal.length>=5],['群峰之巅','通过全部首领试炼',()=>S.legends.wins.every(Boolean)],
  ['七日灯火','累计 7 天完成全部每日挑战',()=>S.legends.days>=7],['北境盟主','完成四章主线',()=>S.quest>=QUESTS.length],
];
function honorsReady() {
  const l=S.legends;
  return Object.entries(dailies).some(([key,d])=>l.counts[key]>=d[2]&&!l.daily.includes(key))||badges.some((d,i)=>!l.medals.includes(i)&&d[2]());
}
function legendBtn(op,id,label,disabled=false,theme='gold') {
  return `<button class="btn sm ${theme}" data-act="legend" data-op="${op}" data-id="${id}" ${disabled?'disabled':''}>${label}</button>`;
}
function renderHonors() {
  const l=S.legends;
  return `<section class="honors"><div class="realm-art saga" style="--realm-art:url(assets/rail.webp)"><small>本地午夜更新　/　星砂 ${l.dust}</small><h3>每日挑战</h3><p>全部领取额外获得 1 枚招募令 · 累计达成 ${l.days} 天</p></div>
    ${Object.entries(dailies).map(([k,[name,text,n]])=>civicRow(name,`${text} ${Math.min(n,l.counts[k]||0)}/${n} · 星砂 +4`,legendBtn('daily',k,l.daily.includes(k)?'已领取':'领取',l.daily.includes(k)||!(l.counts[k]>=n)))).join('')}
    <h3>成就陈列室　${l.medals.length} / ${badges.length}</h3><div class="badges">${badges.map(([name,text,check],i)=>`<article class="${l.medals.includes(i)?'earned':''}">${trailIcon('medal')}<strong>${name}</strong><small>${text}</small>${legendBtn('badge',i,l.medals.includes(i)?'已珍藏':'领取 30 霜币',l.medals.includes(i)||!check())}</article>`).join('')}</div></section>`;
}
const skillTree={
  spark:['燃心','攻击 +6%', 'atk',6], blaze:['长明','攻击 +10%','atk',10,'spark'],
  ice:['坚冰','减伤 +5%','def',5], road:['雪径','负重 +20%','carry',20,'ice'],
};
const relicDefs=[['霜纹指环','稀有','atk',8,'攻击'],['极光吊坠','史诗','def',6,'减伤'],['日冕徽记','传说','carry',25,'负重']];
function legendBonus(id,stat) {
  const l=S.legends, stars=(l.stars[id]||1)-1;
  let bonus=stars*({atk:5,def:2,carry:4}[stat]);
  for(const key of l.skills[id]||[]) if(skillTree[key][2]===stat) bonus+=skillTree[key][3];
  const set=relicDefs.filter((d,i)=>l.relics[i]===id);
  for(const d of set) if(d[2]===stat) bonus+=d[3];
  return bonus+(set.length>=2&&stat==='atk'?10:0)+(set.length===3&&stat==='def'?10:0);
}
function heroAscension(id) {
  const n=S.legends.stars[id]||1;
  return `<div class="ascend">${legendBtn('tree',id,'★'.repeat(n)+'　升星与技能',false,'ghost')}${legendBtn('relics',id,'星辉套装 · '+Object.values(S.legends.relics).filter(x=>x===id).length+'/3',false,'ghost')}</div>`;
}
function openTree(id) {
  const l=S.legends,n=l.stars[id]||1,learned=l.skills[id]||[],points=n-1-learned.length;
  openModal(`<h3>${heroDef(id).name}</h3><div class="star-rank">${'★'.repeat(n)}<span>${'☆'.repeat(5-n)}</span></div><p class="msub">每升一星：攻击 +5%、减伤 +2%、负重 +4%、技能点 +1。星砂来自试炼、每日挑战与重复招募。</p>
    ${civicRow(`星砂 ${l.dust}`,`可用技能点 ${points}`,legendBtn('star',id,n===5?'已满星':`升星 · ${n*10} 星砂`,n===5||l.dust<n*10))}
    <div class="talent-grid">${Object.entries(skillTree).map(([k,[name,desc,,,pre]])=>{
      const locked=pre&&!learned.includes(pre),done=learned.includes(k);
      return legendBtn('learn',`${id}:${k}`,`${name} · ${desc}<small>${done?'已掌握':locked?'前置：'+skillTree[pre][0]:'1 技能点'}</small>`,done||locked||!points,done?'gold':'ghost');
    }).join('')}</div>${legendBtn('respec',id,'返还技能点',!learned.length,'ghost')}`);
}
function openRelics(id) {
  const l=S.legends;
  openModal(`<h3>${heroDef(id).name} · 星辉套装</h3><p class="msub">每位首领首次通关掉落一件唯一遗物。两件套：攻击 +10%；三件套：额外减伤 +10%。</p>
    ${relicDefs.map(([name,rar,,value,stat],i)=>{
      const owner=l.relics[i];
      return civicRow(`${rar} · ${name}`,`${stat} +${value}%　${owner?heroDef(owner).name.split('·')[1]+'持有':l.wins[i]?'未装备':'击败'+bosses[i].name}`,legendBtn('equip',`${id}:${i}`,owner===id?'卸下':owner?'转移':'装备',!l.wins[i]));
    }).join('')}<div class="mactions">${legendBtn('challenge',id,'前往试炼')}</div>`);
}

const bosses=[
  {name:'霜岭守卫',art:'pass',hp:105,pattern:[10,30,0,14],hue:0},
  {name:'深海遗灵',art:'wreck',hp:204,pattern:[16,0,38,22,38],hue:70},
  {name:'焚星之王',art:'beacon',hp:335,pattern:[36,18,0,42,24],hue:174},
];
function enemyMove(d) {
  const b=bosses[d.i],raw=b.pattern[d.turn%b.pattern.length];
  return raw===0?0:raw+(d.hp<=b.hp*.4?8:0);
}
function startDuel(i) {
  const l=S.legends,b=bosses[i];
  if(l.duel||!b||(i&&!l.wins[i-1])) return;
  const hero=heroById(M.champion)||S.heroes[0]||{id:'kaya',lv:1};
  const max=84+heroDefPct(hero)*2+Math.min(50,hero.lv*4);
  l.result=null;
  l.duel={i,id:hero.id,health:max,max,power:15+Math.floor(heroAtkPct(hero)*.38),turn:0,energy:1,hp:b.hp,log:'风雪里，一双眼睛亮了起来。'};
}
function trialDamage(d,move) {
  const bonus=enemyMove(d)===0?1.5:1;
  return Math.round(d.power*bonus*({charge:1,guard:.2,burst:3.2,recover:0}[move]));
}
function playRound(move) {
  const l=S.legends,d=l.duel;
  if(!d||!['charge','guard','burst','recover'].includes(move)) return;
  const cost={charge:0,guard:0,burst:3,recover:2}[move];
  if(d.energy<cost||move==='recover'&&d.health===d.max) return;
  const danger=enemyMove(d),hit=trialDamage(d,move);
  d.energy=Math.min(5,d.energy-cost+(cost?0:1));
  d.hp=Math.max(0,d.hp-hit);
  const taken=d.hp===0?0:move==='guard'?Math.floor(danger*.15):danger;
  const healing=move==='recover'?Math.min(45,d.max-d.health):0;
  d.health=Math.max(0,d.health+healing-taken);d.turn++;d.move=move;
  d.log=`${healing?'恢复 '+healing:'造成 '+hit+' 伤害'} · 承受 ${taken} 伤害`;
  chime(move==='burst'?680:move==='guard'?180:295,.28);
  if(d.hp&&d.health) return;
  const win=d.hp===0,first=win&&!l.wins[d.i],dust=win?(first?15:3+d.i):0;
  if(win) {
    l.wins[d.i]++;l.dust+=dust;dailyEvent('trial');
    S.xp+=30*(d.i+1);if(first) S.frontier.coins+=40;
  }
  l.result={i:d.i,win,first,dust,turn:d.turn}; l.duel=null;
}
function bossArt(i) {
  return `<div class="guardian type${i}" style="--tone:${bosses[i].hue}deg" aria-hidden="true"><img src="assets/guardian.svg" alt=""></div>`;
}
function renderTrial() {
  const l=S.legends,d=l.duel,res=l.result;
  if(res) return `<section class="homecoming trial-result" style="--scene:url(assets/${bosses[res.i].art}.webp)">${bossArt(res.i)}<small>${bosses[res.i].name}　/　${res.turn} 回合</small><h3>${res.win?'试炼通过':'风雪未息'}</h3>
    <p>${res.win?`星砂 +${res.dust} · 英雄经验 +${30*(res.i+1)}`:'英雄与部队没有损失。格挡重击，留住能量，在首领虚弱时释放星爆。'}</p>${res.first?`<strong>首次通关 · ${relicDefs[res.i][0]} · 霜币 +40</strong>`:''}<div class="depart">${legendBtn('back','','返回试炼')}${legendBtn('duel',res.i,'再次挑战',false,'ghost')}</div></section>`;
  if(!d) {
    const team=S.heroes.length?S.heroes:[{id:'kaya',lv:1}],selected=heroById(M.champion)||team[0];
    return `<section class="trials"><header><h2>群峰试炼</h2><span>星砂 ${l.dust}　·　${l.wins.filter(Boolean).length}/3</span></header>
      <div class="champions">${team.map(h=>`<button data-act="legend" data-op="champion" data-id="${h.id}" aria-pressed="${selected.id===h.id}">${portrait(heroDef(h.id))}<span>${heroDef(h.id).name.split('·')[1]} · ${S.heroes.length?'Lv.'+h.lv:'助战'}</span></button>`).join('')}</div>
      <div class="bosses">${bosses.map((b,i)=>`<article style="--scene:url(assets/${b.art}.webp)">${bossArt(i)}<small>0${i+1}　/　${l.wins[i]?'胜利 '+l.wins[i]+' 次':'首通 · 星砂 15'}</small><h3>${b.name}</h3><p>${relicDefs[i][1]} · ${relicDefs[i][0]}${l.wins[i]?'　已获得':''}</p>${legendBtn('duel',i,i&&!l.wins[i-1]?'通过前一关解锁':'进入试炼',i&&!l.wins[i-1])}</article>`).join('')}</div></section>`;
  }
  const b=bosses[d.i],danger=enemyMove(d);
  return `<div class="arena" data-move="${d.move||'start'}"><section class="arena-scene" style="--scene:url(assets/${b.art}.webp)"><small>第 ${d.turn+1} 回合${d.hp<=b.hp*.4?'　·　狂暴':''}</small><h2>${b.name}</h2><progress value="${d.hp}" max="${b.hp}"></progress><b>${d.hp} / ${b.hp}</b>${bossArt(d.i)}<strong>${danger?`${danger>=30?'重击':'冲击'}将至 · ${danger} 伤害`:'虚弱 · 本回合受到伤害 ×1.5'}</strong></section>
    <section class="moves"><div class="duelist">${portrait(heroDef(d.id))}<div>${heroDef(d.id).name}<progress max="${d.max}" value="${d.health}"></progress><small>生命 ${d.health}/${d.max}　·　能量 ${d.energy}/5</small></div></div><p>${d.log}</p>
    <div class="talent-grid">${legendBtn('move','charge',`聚力<small>伤害 ${trialDamage(d,'charge')} · 能量 +1</small>`)}${legendBtn('move','guard',`格挡<small>伤害 ${trialDamage(d,'guard')} · 减伤 85% · 能量 +1</small>`,false,'ghost')}${legendBtn('move','burst',`星爆<small>伤害 ${trialDamage(d,'burst')} · 能量 −3</small>`,d.energy<3)}${legendBtn('move','recover',`复苏<small>恢复 ${Math.min(45,d.max-d.health)} · 能量 −2</small>`,d.energy<2||d.health===d.max,'ghost')}</div>${legendBtn('retreat','','退出本场',false,'ghost')}</section></div>`;
}

const cityLooks={
  aurora:['极光之城','theme',120,'青绿色极光横穿雪谷，冷光映上城墙。'],
  sunset:['长夜余晖','theme',100,'赤金天幕下，余烬随风掠过屋顶。'],
  copper:['赤铜工坊','trim',70,'铜色屋面与红金垂旗，点亮每座街区。'],
  glass:['琉璃雪堡','trim',85,'蓝晶屋顶挂起冰棱，灯火换成冰蓝。'],
};
function renderThemes() {
  const l=S.legends;
  return `<div class="looks">${Object.entries(cityLooks).map(([key,[name,slot,price,desc]])=>`<button data-act="legend" data-op="previewLook" data-id="${key}"><div class="look ${key}">${slot==='trim'?districtArt('house',5,false,true):''}</div><small>${slot==='theme'?'城市主题':'建筑装饰'}</small><strong>${name}</strong><span>${l[slot]===key?'已使用':l.owned.includes(key)?'已拥有':price+' 霜币'}</span><p>${desc}</p></button>`).join('')}</div>`;
}
function previewLook(key) {
  const l=S.legends,[name,slot,price,desc]=cityLooks[key],owned=l.owned.includes(key);
  openModal(`<div class="look ${key}">${slot==='trim'?districtArt('house',5,false,true):''}</div><h3>${name}</h3><p class="msub">${desc} 仅改变外观。</p><div class="mactions">${legendBtn('look',key,owned?(l[slot]===key?'恢复原装':'使用外观'):`购买并使用 · ${price} 霜币`,!owned&&S.frontier.coins<price)}</div>`);
  paintDistricts();
}
function drawSky(ctx,ts,w,h,cold) {
  const theme=S.legends?.theme || 'original';
  if(theme==='original'&&cold<.1) return;
  ctx.save();ctx.globalCompositeOperation='screen';
  if(theme==='aurora') {
    for(let i=0;i<3;i++) {
      const g=ctx.createLinearGradient(0,0,0,h*.52);
      g.addColorStop(0,'transparent');g.addColorStop(.6,['#47edba4f','#77a7fa59','#54fbd844'][i]);g.addColorStop(1,'transparent');
      ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);
      for(let x=0;x<=w+6;x+=6) ctx.lineTo(x,h*(.31+.08*Math.sin(x/w*7+ts/3100+i)+i*.035+.02*Math.sin(x/33+ts/1200)));
      ctx.lineTo(w,0);ctx.fill();
    }
  } else if(theme==='sunset') {
    ctx.fillStyle='#ffb849cf';
    for(let i=0;i<60;i++) ctx.fillRect((i*71+ts*.018)%w,h-(i*89+ts*.035)%h,1.8,3);
  }
  if(cold>.1) {
    ctx.globalAlpha=cold*.45;ctx.fillStyle='#bde8ff';
    for(let i=0;i<24;i++) {
      const y=(i*137+ts*.014)%h,x=w-(i*269+ts*.18)%(w+120);
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+35,y-12,x+110,y-9);ctx.lineTo(x+27,y-6);ctx.fill();
    }
  }
  ctx.restore();
}
function legendAction({op,id}) {
  const l=S.legends,[hero,key]=id.split(':'),h=heroById(hero),n=l.stars[hero]||1;
  const list=l.skills[hero]||[];
  let reopen;
  refreshDay();
  switch(op) {
    case 'tree': if(h) openTree(hero);return;
    case 'relics': if(h) openRelics(hero);return;
    case 'star':
      if(!h||n>=5||l.dust<n*10) return;
      l.dust-=n*10;l.stars[hero]=n+1;chime(740,.75);reopen=openTree;break;
    case 'learn': {
      const skill=skillTree[key];
      if(!h||!skill||list.length>=n-1||list.includes(key)||(skill[4]&&!list.includes(skill[4]))) return;
      l.skills[hero]=[...list,key];reopen=openTree;break;
    }
    case 'respec': if(!h) return; l.skills[hero]=[];reopen=openTree;break;
    case 'equip':
      if(!h||!l.wins[key]) return;
      if(l.relics[key]===hero) delete l.relics[key];else l.relics[key]=hero;
      reopen=openRelics;break;
    case 'daily': {
      if(!dailies[id]||l.daily.includes(id)||!(l.counts[id]>=dailies[id][2])) return;
      l.daily.push(id);l.dust+=4;
      if(l.daily.length===3) {l.days++;S.tokens++;toast('今日全部达成 · 星砂 +4 · 招募令 +1','gold');}
      else toast('星砂 +4','gold');break;
    }
    case 'badge':
      if(!badges[id]?.[2]()||l.medals.includes(+id)) return;
      l.medals.push(+id);S.frontier.coins+=30;toast('成就已珍藏 · 霜币 +30','gold');break;
    case 'champion': if(h) M.champion=id;break;
    case 'challenge': if(h) {M.champion=id;realmAction({op:'tab',id:'trial'});}return;
    case 'duel':startDuel(+id);$('#view').scrollTop=0;break;
    case 'move':playRound(id);break;
    case 'retreat':return openModal(`<h3>退出本场试炼？</h3><p class="msub">当前回合进度将丢失，不消耗任何物资。</p><div class="mactions"><button class="btn ghost" data-act="closeModal">继续</button>${legendBtn('abandon','','确认退出')}</div>`);
    case 'abandon':l.duel=null;closeModal();break;
    case 'back':l.result=null;break;
    case 'previewLook':return previewLook(id);
    case 'look': {
      const [,slot,price]=cityLooks[id];
      if(!l.owned.includes(id)) {
        if(S.frontier.coins<price) return;
        S.frontier.coins-=price;l.owned.push(id);
      }
      l[slot]=l[slot]===id?'original':id;closeModal();break;
    }
    default:return;
  }
  save();renderAll();if(reopen) reopen(hero);
}
