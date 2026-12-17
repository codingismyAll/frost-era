'use strict';

const neighbors = [
  {name:'松岭公社',city:13,art:'pass',icon:'trees',motto:'雪线以北，最后一片常青林仍在生长。',cost:{wood:80},cargo:{food:110,coal:20},seconds:45,bonus:'前哨产量 +25%'},
  {name:'浮冰港',city:43,art:'wreck',icon:'compass',motto:'海面封冻后，船长们把桅杆装上雪橇。',cost:{food:100},cargo:{iron:55,wood:30},seconds:60,bonus:'开放第二支商队'},
  {name:'铸星工联',city:66,art:'rail',icon:'cog',motto:'每一节钢轨上，都刻着铸造它的人的名字。',cost:{coal:50,iron:20},cargo:{wood:140,food:70},seconds:75,bonus:'奇观物资消耗 −20%'},
];
const wonders = [
  {name:'长明灯塔',art:'beacon',story:'船队在极夜迷航了七次。第八次出发前，我们要让夜空多一颗星。',bonus:'商队往返时间 −25%',cost:{wood:180,iron:60}},
  {name:'冰下大仓',art:'wreck',story:'在沉船的双层船壳之间，工匠发现了整整一冬也不会融化的冰窖。',bonus:'每种资源容量 +3000',cost:{food:240,wood:180,coal:60}},
  {name:'极光天文台',art:'rail',story:'三城的观测员终于拼合整张星图。冰原之外，还有一片温暖的大陆。',bonus:'前哨产量 +50%，每次贸易学识 +8',cost:{iron:120,coal:140,wood:250}},
];
const calamities=[
  ['雪崩封路','山腰的雪墙埋住了栈道。','铺架木桥',{wood:90}],
  ['冰河决口','冰水漫过了低地的仓棚。','加固堤坝',{iron:35}],
  ['地热井停摆','供热管道冻结，换班工人无法进站。','启动备用炉',{coal:50}],
];
const accords=[
  ['林中夜校','公社的老校长愿意送来一批林业手册，但雪橇上最后一个空位原本留给了粮袋。'],
  ['海图室的钥匙','港务长打开了旧海图室。船上只能再装下一车矿石，或搭载两位测绘员。'],
  ['车厢里的大学','工程师提议把最后一节货厢改成流动教室。也有人希望保留这节货厢，让更多物资过冬。'],
];
function newRealm() {
  return {tab:'wilds',posts:{},trust:[0,0,0],allies:[false,false,false],journeys:[],trades:0,
    stages:[0,0,0],accords:[null,null,null],crisis:null,untilEvent:120,resolved:0,log:[]};
}
function postCount() { return Object.keys(S.realm.posts).length; }
function wonderBuilt(i) { return S.realm.stages[i]===3; }
function allyCount() { return S.realm.allies.filter(Boolean).length; }
function borders(i) {
  return [i-9,i+9,i-1,i+1].filter(j=>j>=0&&j<81&&Math.abs(j%9-i%9)<=1);
}
function linked(i) { return borders(i).some(j=>j===40||S.realm.posts[j]); }
function embassyAt(i) { return neighbors.findIndex(f=>f.city===i); }
function canSettle(i) {
  return Number.isInteger(i)&&i>=0&&i<81&&i!==40&&embassyAt(i)<0&&!S.realm.posts[i]&&revealed(i)&&linked(i);
}
function localResource(i) { return ['food','wood','coal','iron'][(i%9+Math.floor(i/9)*2+(i>=45?2:0))%4]; }
function postCost(i) { const d=tileDist(i);return {wood:d*50,food:d*35}; }
function postYield(i) {
  const r=S.realm;
  return (2+tileDist(i))*(1+(r.allies[0] ? .25 : 0)+(wonderBuilt(2) ? .5 : 0))*(r.crisis?.tile===i?0:1);
}
function realmOutput() {
  const rates={food:0,wood:0,coal:0,iron:0};
  for(const key of Object.keys(S.realm.posts)) rates[localResource(+key)]+=postYield(+key);
  return rates;
}
function recordRealm(text) {
  const log=S.realm.log;
  log.unshift(`第 ${clockPhase().day} 日 · ${text}`);log.length=Math.min(log.length,6);
  toast(text,'gold');
}
function tradeQuote(i) {
  const f=neighbors[i], r=S.realm;
  const seconds=Math.round(f.seconds*(linked(f.city)?70:100)*(wonderBuilt(0)?75:100)/10000);
  const cargo=Object.fromEntries(Object.entries(f.cargo).map(([key,n])=>[key,r.accords[i]==='freight'?Math.round(n*1.25):n]));
  return {seconds,cargo,coins:r.allies[i]?18:10,lore:(wonderBuilt(2)?12:4)+(r.accords[i]==='scholars'?6:0)};
}
function settleCaravans() {
  const r=S.realm, time=now();
  const arrived=r.journeys.filter(j=>j.end<=time);
  if(!arrived.length) return;
  r.journeys=r.journeys.filter(j=>j.end>time);
  for(const j of arrived) {
    const f=neighbors[j.id];
    // Convert excess cargo to knowledge so a full warehouse never blocks a route.
    let overflow=0;
    for(const [key,n] of Object.entries(j.cargo)) overflow+=Math.max(0,n-Math.max(0,storageCap()-S.res[key]));
    const lore=j.lore+Math.floor(overflow/10);
    gainRes(j.cargo); S.frontier.coins+=j.coins; S.civ.lore+=lore;
    r.trust[j.id]=Math.min(100,r.trust[j.id]+20);r.trades++;dailyEvent('trade');
    recordRealm(`${f.name}商队归来 · 霜币 +${j.coins} · 学识 +${lore}`);
  }
}
function tickRealm(dt,offline) {
  const r=S.realm;
  if(!offline) settleCaravans();
  if(!postCount()) return;
  for(const [key,n] of Object.entries(realmOutput())) if(n) S.res[key]=Math.min(storageCap(),S.res[key]+n*dt/60);
  if(offline||document.hidden||r.crisis) return;
  r.untilEvent-=dt;
  if(r.untilEvent<=0) {
    r.crisis={tile:+pick(Object.keys(r.posts)),type:Math.floor(Math.random()*calamities.length)};
    recordRealm(`${calamities[r.crisis.type][0]} · 一处前哨停产`);
    save();
  }
}
function realmText(amounts) {
  return Object.entries(amounts).filter(([,n])=>n>0).map(([k,n])=>`${RES[k].name} ${Math.round(n*100)/100}`).join(' · ');
}
function realmButton(op,id,text,disabled=false,style='gold') {
  return `<button class="btn sm ${style}" data-act="realm" data-op="${op}" data-id="${id}" ${disabled?'disabled':''}>${text}</button>`;
}
function realmNavigation() {
  const r=S.realm;
  return `<div class="realm-tabs">${Object.entries({wilds:'荒原',land:'领地',diplomacy:'邦交',wonders:'奇观',trial:'试炼'}).map(([id,name])=>`<button data-act="realm" data-op="tab" data-id="${id}" aria-pressed="${r.tab===id}">${name}${id==='land'&&r.crisis?' · 告急':''}</button>`).join('')}</div>`;
}
function renderCrisis() {
  const event=S.realm.crisis;
  if(!event) return '';
  const [title,desc,action,cost]=calamities[event.type];
  return `<section class="calamity"><h3>${title}</h3><p>${desc}${RES[localResource(event.tile)].name}前哨暂时停产。</p>
    ${civicRow(action,realmText(cost)+' · 民心 +5',realmButton('relief','fund','拨款',!canPay(cost)))}
    ${civicRow('居民轮班抢修','不消耗物资 · 民心 −3',realmButton('relief','local','动员',false,'ghost'))}
    ${allyCount()?civicRow('请求盟友支援','学识 −8 · 民心 +8',realmButton('relief','ally','求援',S.civ.lore<8)):''}</section>`;
}
function caravanRoutes() {
  return S.realm.journeys.map(j=>{
    const tile=neighbors[j.id].city, dx=tile%9-4, dy=Math.floor(tile/9)-4;
    const t=Math.max(0,Math.min(1,1-(j.end-now())/j.duration));
    const p=1-Math.abs(2*t-1);
    return `<div class="trade-line" aria-hidden="true" style="width:${Math.hypot(dx,dy)*100/9}%;transform:rotate(${Math.atan2(dy,dx)}rad)"><i style="left:${100*p}%"></i></div>`;
  }).join('');
}
function renderLand() {
  const r=S.realm;
  let map='';
  for(let i=0;i<81;i++) {
    const f=embassyAt(i), key=localResource(i);
    const status=i===40?'capital':f>=0?'embassy':r.crisis?.tile===i?'damaged':r.posts[i]?'owned':canSettle(i)?'open':revealed(i)?'distant':'fog';
    const label={capital:'主城',embassy:neighbors[f]?.name,owned:'已驻守',open:'可建前哨',damaged:'停产',distant:'未连接',fog:'迷雾'}[status];
    const icon={capital:'castle',embassy:neighbors[f]?.icon,damaged:'wind',owned:'flag',open:terrainIcons[key]}[status];
    const title=label+(f<0&&i!==40&&revealed(i)?` · ${RES[key].name}`:'');
    map+=`<button class="province ${status}" title="${title}" aria-label="${title}" data-act="realm" data-op="plot" data-id="${i}">${icon?trailIcon(icon):''}</button>`;
  }
  return `<div class="realm-grid"><section><header><h2>北境疆域</h2><span>前哨 ${postCount()} / 77</span></header><div class="provinces">${map}${caravanRoutes()}</div><div class="map-key"><span>已驻守</span><span>可扩张</span><span>邻邦</span></div></section>
    <section>${renderCrisis()}<h3>边境补给</h3><p>${realmText(realmOutput())||'暂无产出'}${postCount()?' / 分钟':''}</p>
    <p>沿相邻地块设立前哨。瞭望塔与星图扩大视野，连接邻邦后商队用时减少 30%。</p>
    ${neighbors.map((f,i)=>civicRow(f.name,linked(f.city)?'商路已接通':'雪路未接通',realmButton('visit',i,'访问',false,'ghost'))).join('')}
    <h3>边境来信</h3>${r.log.map(line=>`<p>${line}</p>`).join('')||'<p>一封盖着松枝蜡印的信从北方送来。信里只有一张通往公社的旧路图。</p>'}</section></div>`;
}
function inspectProvince(i) {
  if(i===40) { S.view='city'; renderAll(); return; }
  const f=embassyAt(i);
  if(f>=0) return realmAction({op:'visit',id:f});
  if(!revealed(i)) return toast('升级瞭望塔或研究星图测绘以扩大视野');
  if(!linked(i)&&!S.realm.posts[i]) return toast('需要先连接上下左右的相邻地块');
  if(S.realm.crisis?.tile===i) return openModal(renderCrisis());
  const key=localResource(i), cost=postCost(i);
  openModal(`<h3>${RES[key].name}前哨 · ${i%9+1}, ${Math.floor(i/9)+1}</h3><p class="msub">距离主城 ${tileDist(i)} 格 · 每分钟补给 ${postYield(i)} ${RES[key].name}</p>${S.realm.posts[i]?'<p class="good">前哨运转中</p>':civicRow('设立前哨',realmText(cost),realmButton('occupy',i,'驻守',!canPay(cost)))}`);
}
function allyTerms(i) { return {food:120,wood:120,[i===1?'iron':'coal']:40}; }
function accordStatus(i) {
  const r=S.realm;
  if(r.accords[i]) return `<p class="gold">${r.accords[i]==='freight'?'增载协议 · 货物 +25%':'学者随行 · 学识 +6'}</p>`;
  return realmButton('discuss',i,r.trust[i]>=40?`使节来信 · ${accords[i][0]}`:'信赖 40 开启协议',r.trust[i]<40,'ghost');
}
function renderDiplomacy() {
  const r=S.realm,full=r.journeys.length>=1+Number(r.allies[1]);
  return `<section class="realm-cards"><header><h2>三城使馆</h2><span>商队 ${r.journeys.length}/${1+Number(r.allies[1])}　·　已结盟 ${allyCount()}/3</span></header>
    <div class="partners">${neighbors.map((f,i)=>{
      const active=r.journeys.find(j=>j.id===i), offer=tradeQuote(i), ally=r.allies[i], terms=allyTerms(i);
      return `<article class="${M.partner===i?'visiting':''}"><div class="realm-art" style="--realm-art:url(assets/${f.art}.webp)"><small>${ally?'盟友':r.trust[i]>=60?'可缔约':r.trust[i]?'友好':'初识'}　/　信赖 ${r.trust[i]}</small><h3>${f.name}</h3></div><p>${f.motto}</p>
        <div class="manifest"><small>运出　${realmText(f.cost)}</small><strong>带回　${realmText(active?.cargo??offer.cargo)}</strong><small>霜币 +${active?.coins??offer.coins} · 学识 +${active?.lore??offer.lore} · 信赖 +${Math.min(20,100-r.trust[i])}</small></div>
        ${active?`<div class="convoy"><progress value="${Math.max(0,active.duration-active.end+now())}" max="${active.duration}"></progress>${active.end-now()>active.duration/2?'去程':'返程'} · ${ftime(active.end-now())} 后到家</div>`:realmButton('send',i,full?'商队忙碌':!canPay(f.cost)?'物资不足':`派出商队 · ${offer.seconds} 秒`,full||!canPay(f.cost))}
        ${accordStatus(i)}<h4>${ally?'盟约生效':'缔约条件 · 信赖 60'}</h4><p>${f.bonus}${ally?'':`<br>${realmText(terms)}`}</p>
        ${ally?'':realmButton('ally',i,'签署盟约',r.trust[i]<60||!canPay(terms),'ghost')}</article>`;
    }).join('')}</div><p>商队离线也能归来。盟友贸易额外获得 8 霜币；超出仓储的货物每 10 单位转为 1 学识。</p></section>`;
}
function wonderPrice(i) {
  const rate=(S.realm.stages[i]+1)*(S.realm.allies[2] ? .8 : 1);
  return Object.fromEntries(Object.entries(wonders[i].cost).map(([k,v])=>[k,Math.round(v*rate)]));
}
function wonderReady(i) { return postCount()>=3 && S.realm.trust[i]>=20; }
function renderWonders() {
  return `<section class="realm-cards"><header><h2>世界奇观</h2><span>已落成 ${wonders.filter((_,i)=>wonderBuilt(i)).length} / 3</span></header><div class="partners">${wonders.map((w,i)=>{
    const n=S.realm.stages[i], price=wonderPrice(i);
    return `<article><div class="realm-art" style="--realm-art:url(assets/${w.art}.webp)"><small>${neighbors[i].name}　/　${n} 期完工</small><h3>${w.name}</h3></div><p>${w.story}</p>
      <div class="milestones">${[1,2,3].map(step=>`<i class="${step<=n?'passed':''}"></i>`).join('')}</div><strong>${w.bonus}</strong>
      ${n===3?'<p class="gold">奇观落成 · 永久生效</p>':`<p>${wonderReady(i)?realmText(price):`需要 3 座前哨及${neighbors[i].name}信赖 20`}</p>${realmButton('wonder',i,['奠基','建造主体','竣工'][n],!wonderReady(i)||!canPay(price))}`}</article>`;
  }).join('')}</div></section>`;
}

function realmAction({op,id}) {
  const r=S.realm, i=Number(id), f=neighbors[i];
  switch(op) {
    case 'tab':
      if(!['wilds','land','diplomacy','wonders','trial'].includes(id)) return;
      closeModal(); S.view='world'; r.tab=id; M.partner=null; $('#view').scrollTop=0; break;
    case 'visit':
      if(!f) return;
      r.tab='diplomacy'; M.partner=i; break;
    case 'plot': return inspectProvince(i);
    case 'occupy': {
      const price=postCost(i);
      if(!canSettle(i)||!canPay(price)) return;
      pay(price); r.posts[i]=true; closeModal();
      recordRealm(`${RES[localResource(i)].name}前哨建成 · 驻地 ${postCount()}`); break;
    }
    case 'send': {
      if(!f||r.journeys.length>=1+Number(r.allies[1])||r.journeys.some(j=>j.id===i)||!canPay(f.cost)) return;
      const {seconds,coins,lore,cargo}=tradeQuote(i), duration=seconds*1000;
      pay(f.cost);r.journeys.push({id:i,end:now()+duration,duration,coins,lore,cargo});
      toast(`商队已前往${f.name}`,'gold'); break;
    }
    case 'discuss':
      if(!f||r.accords[i]||r.trust[i]<40) return;
      return openModal(`<h3>${accords[i][0]}</h3><p class="msub">${accords[i][1]}</p><p class="gold">签署后不可改选，从下次派出商队起生效。</p>${civicRow('增载协议','返程货物 +25%',realmButton('freight',i,'签署'))}${civicRow('学者随行','每次贸易额外获得 6 学识',realmButton('scholars',i,'签署',false,'ghost'))}`);
    case 'freight': case 'scholars':
      if(!f||r.accords[i]||r.trust[i]<40) return;
      r.accords[i]=op;closeModal();recordRealm(`${f.name} · ${op==='freight'?'增载协议':'学者随行'}`);break;
    case 'ally': {
      const price=allyTerms(i);
      if(!f||r.allies[i]||r.trust[i]<60||!canPay(price)) return;
      pay(price);r.allies[i]=true;changeMood(5);
      chronicle(`与${f.name}签署盟约`);recordRealm(`盟约生效 · ${f.bonus}`);break;
    }
    case 'relief': {
      if(!r.crisis) return;
      const [name,,,cost]=calamities[r.crisis.type];
      if(id==='fund'&&canPay(cost)) { pay(cost); changeMood(5); }
      else if(id==='ally'&&allyCount()&&S.civ.lore>=8) { S.civ.lore-=8; changeMood(8); }
      else if(id==='local') changeMood(-3);
      else return;
      r.crisis=null;r.untilEvent=300+Math.floor(Math.random()*180);r.resolved++;
      closeModal();recordRealm(`${name}已解除 · 前哨恢复生产`);break;
    }
    case 'wonder': {
      if(!wonders[i]||!wonderReady(i)||wonderBuilt(i)||!canPay(wonderPrice(i))) return;
      pay(wonderPrice(i));r.stages[i]++;
      if(wonderBuilt(i)) {
        chronicle(`${wonders[i].name}落成`);recordRealm(`${wonders[i].name} · ${wonders[i].bonus}`);
      } else toast(`第 ${r.stages[i]} 期完工`,'good');
      break;
    }
    case 'chapter':
      if(!chapters[i]||i>currentChapter()) return;
      M.chapter=i; $('#view').scrollTop=0;break;
    default:return;
  }
  save();renderAll();
  if(op==='visit') $('.visiting')?.scrollIntoView({block:'nearest'});
}

const chapters=[
  {start:0,name:'冰原余生',art:'pass',intro:'雪线吞没了旧家园。十二个人、一座熔炉，成了这个冬天仅剩的希望。',end:'篝火长成了城市。冰原领主收到第一封外邦来信，信封上压着一枚松枝。'},
  {start:15,name:'雪线以外',art:'rail',intro:'信从松岭公社寄来：“你们也看见了那道光吗？”沿着废弃的铁轨，把灯火送到下一座山口。',end:'商队带回了两张残图。拼在一起，海岸边的第三座城显出了轮廓。'},
  {start:19,name:'三城来信',art:'wreck',intro:'浮冰港断了粮，铸星工联缺少燃料。三位使者都想知道，谁愿意在风雪最紧的时候伸手。',end:'第一份盟约的背面，是一张长明灯塔的蓝图。它的光，要照到三座城。'},
  {start:23,name:'长明之约',art:'beacon',intro:'冰原上第一次有了共同的时钟。三城决定把不同的技艺留在同一条路上。',end:'第一列夜车准点抵达。站台上没有人举着火把，因为从这里到海边，每一盏灯都亮着。称号解锁：北境盟主。'},
];
const realmQuests=[
  {name:'建立第一座前哨',tab:'land',check:()=>postCount()>=1,reward:{res:{wood:200,food:100}}},
  {name:'完成一次商队贸易',tab:'diplomacy',check:s=>s.realm.trades>=1,reward:{res:{coal:100,iron:60}}},
  {name:'建立 3 座前哨',tab:'land',check:()=>postCount()>=3,reward:{speedups:2}},
  {name:'与两座城完成贸易',tab:'diplomacy',check:s=>s.realm.trust.filter(Boolean).length>=2,reward:{tokens:1,xp:150}},
  {name:'接通一条邻邦商路',tab:'land',check:()=>neighbors.some(f=>linked(f.city)),reward:{res:{wood:350,food:250}}},
  {name:'解除一次前哨灾情',tab:'land',check:s=>s.realm.resolved>=1,reward:{res:{iron:150,coal:150}}},
  {name:'与三座城完成贸易',tab:'diplomacy',check:s=>s.realm.trust.every(Boolean),reward:{tokens:2}},
  {name:'签订第一份盟约',tab:'diplomacy',check:()=>allyCount()>=1,reward:{res:{wood:500,iron:180}}},
  {name:'完成一座世界奇观',tab:'wonders',check:s=>s.realm.stages.includes(3),reward:{xp:450,tokens:1}},
  {name:'建立 8 座前哨',tab:'land',check:()=>postCount()>=8,reward:{res:{coal:450,iron:300}}},
  {name:'与三座城全部结盟',tab:'diplomacy',check:()=>allyCount()===3,reward:{tokens:3,speedups:3}},
  {name:'建成全部三座奇观',tab:'wonders',check:s=>s.realm.stages.every(n=>n===3),reward:{tokens:5,xp:1200}},
];
function chapterOf(index) { return chapters.filter(ch=>ch.start<=index).length-1; }
function currentChapter() { return chapterOf(S.quest); }
function chapterIntro(i) {
  const c=chapters[i];
  return `<div class="realm-tabs">${chapters.map((ch,j)=>`<button data-act="realm" data-op="chapter" data-id="${j}" aria-pressed="${i===j}" ${j>currentChapter()?'disabled':''}>第${'一二三四'[j]}章</button>`).join('')}</div>
    <div class="realm-art saga" style="--realm-art:url(assets/${c.art}.webp)"><h3>${c.name}</h3><p>${S.quest>=(chapters[i+1]?.start??QUESTS.length)?c.end:c.intro}</p></div>`;
}
function finishChapter(i) {
  M.chapter=null;$('#view').scrollTop=0;
  const c=chapters[i];
  openModal(`<div class="realm-art saga" style="--realm-art:url(assets/${c.art}.webp)"><small>篇章完成</small><h3>${c.name}</h3><p>${c.end}</p></div><div class="mactions"><button class="btn gold" data-act="closeModal">${chapters[i+1]?'下一章 · '+chapters[i+1].name:'返回北境'}</button></div>`);
}
