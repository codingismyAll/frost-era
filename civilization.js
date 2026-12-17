'use strict';

const seasonLength = 14 * 86400000;
const civicDay = 360000;
const councils = [
  ['第一间公屋','城里只剩一间有暖气的空屋。木匠想办一所夜校，值夜人则希望给新来的家庭留个落脚处。','开办夜校','安置新家'],
  ['白桦林的边界','河谷的树皮上刻着历年的水位。测绘员想进林拓印，孩子们想把林间空地留给冬祭。','拓印年轮','筹办冬祭'],
  ['最后一班车','南行列车还剩一节空车厢。装书的箱子和离乡探亲的工人都在月台等候。','运回藏书','开通客运'],
  ['钟楼的铜管','旧钟楼拆下来的铜管够做一架观测仪，也能给浴室换上新水管。','观测极光','修缮浴室'],
  ['冰海的声音','夜里，电台接收到一段反复播放的钢琴曲。只有一台录音机还在运转。','分析信号','全城广播'],
];
const sciences = {
  works:['标准工棚','建造时间 −5%',3], vault:['地下粮仓','资源容量 +500',3,'works'],
  survey:['星图测绘','视野半径 +1',1], sled:['冰道运输','行军时间 −5%',3,'survey'],
  school:['公共教育','生产效率 +4%',3], camp:['野外营地','新远征体力 +1',3,'school'],
};
const talents = {builder:['营造师','建造时间 −4%'],guide:['领航员','行军时间 −4%'],steward:['执政官','生产效率 +4%']};
const challenges = {
  build:['扩建城镇','建造、升级或修缮街道',6], haul:['满载而归','带回地图战利品',8],
  weather:['风雪守望','度过寒潮',5], finish:['越过雪线','完成远征',4],
  vote:['议会之声','裁决议题',5], site:['遗迹寻踪','勘探遗址',4],
};
const campaigns = [ ['拓荒之春','build','site','finish','vote'],['长昼航线','haul','finish','site','weather'],['极夜守望','weather','vote','build','haul'] ];
function newSeason(n) { return {n,counts:{},claimed:[],sites:{}}; }
function newCiv() {
  return {origin:Date.now(), mood:60, lore:20, xp:0, tech:{}, skills:{}, gear:{}, tales:{},
    acts:0, nextVote:0, record:[], season:newSeason(1), medals:0};
}
function rolloverSeason() {
  const c=S.civ, n=1+Math.floor((now()-c.origin)/seasonLength);
  if(n<=c.season.n) return;
  c.season=newSeason(n);
  toast(`第 ${n} 赛季开启 · 遗址已刷新`,'gold');
  save();
}
function campaign() { return campaigns[(S.civ.season.n-1)%campaigns.length]; }
function changeMood(amount) { S.civ.mood=Math.max(0,Math.min(100,S.civ.mood+amount)); }
function science(id) { return S.civ.tech[id] || 0; }
function talent(id) { return S.civ.skills[id] || 0; }
function gearLevel(id,key) { return S.civ.gear[id]?.[key] || 0; }
function moodBonus() { return S.civ.mood>=75 ? 10 : S.civ.mood<35 ? -10 : 0; }
function civicRate() { return 1+(moodBonus()+4*science('school')+4*talent('steward'))/100; }
function lordLevel() { return Math.min(15,1+Math.floor(S.civ.xp/60)); }
function freePoints() { return lordLevel()-Object.values(S.civ.skills).reduce((a,b)=>a+b,0); }
function civicProgress(event) {
  rolloverSeason();
  const c=S.civ, counts=c.season.counts;
  const gain={build:6,haul:4,weather:3,step:1,finish:12,vote:5,site:5}[event];
  if(!gain) return;
  const before=lordLevel();
  c.lore+=gain; c.xp+=gain*2;
  counts[event]=(counts[event]||0)+1;
  if(lordLevel()>before) toast(`领主 Lv.${lordLevel()} · 获得 1 点天赋`,'gold');
}
function clockPhase() {
  const elapsed=Math.max(0,now()-S.civ.origin);
  const phase=Math.floor(elapsed/civicDay*4)%4;
  return {day:1+Math.floor(elapsed/civicDay),phase,name:['晨曦','白昼','黄昏','极夜'][phase]};
}
function cityClock() {
  const {day,phase,name}=clockPhase();
  return `<div class="skylight phase${phase}"></div><button class="city-clock" data-act="civic" data-op="tab" data-id="hall">第 ${day} 日 · ${name}<small>民心 ${S.civ.mood}　${now()>=S.civ.nextVote?'议事待决':'议事厅'}</small></button>`;
}
function civBtn(op,id,text,disabled=false,style='gold') {
  return `<button class="btn sm ${style}" data-act="civic" data-op="${op}" data-id="${id}" ${disabled?'disabled':''}>${text}</button>`;
}
function civicRow(name,info,action) { return `<div class="civic-row"><div><strong>${name}</strong><small>${info}</small></div>${action}</div>`; }
function renderCiv() {
  const c=S.civ, tab=M.civTab || 'hall';
  const tabs={hall:['议事厅',renderHall],research:['科技树',renderResearch],lord:['领主天赋',renderLord],season:['赛季',renderSeason]};
  return `<section class="civ-page"><header class="civ-banner"><small>北境议会　/　第 ${clockPhase().day} 日</small><h2>${['炉火聚落','冰河城邦','北境联邦','极光文明'][Math.min(3,Math.floor((lordLevel()-1)/4))]}</h2>
    <div>领主 Lv.${lordLevel()}　·　学识 ${c.lore}　·　民心 ${c.mood}</div></header>
    <div class="civ-tabs">${Object.entries(tabs).map(([key,[name]])=>`<button data-act="civic" data-op="tab" data-id="${key}" aria-pressed="${key===tab}">${name}</button>`).join('')}</div>
    ${tabs[tab][1]()}</section>`;
}
function renderHall() {
  const c=S.civ, [title,body,study,care]=councils[c.acts%councils.length];
  const wait=c.nextVote-now();
  return `<div class="civ-columns"><section><h3>${wait>0?'议会休会':title}</h3>
    ${wait>0?`<p>下一项议题「${title}」将在 ${ftime(wait)} 后提交。</p>`:`<p>${body}</p>
    ${civicRow(study,'学识 +25 · 民心 −5',civBtn('vote','study','批准'))}
    ${civicRow(care,'食物 −60 · 学识 +5 · 民心 +15',civBtn('vote','care',S.res.food<60?'缺少食物':'批准',S.res.food<60,'ghost'))}`}
    <h3>民心 ${c.mood} / 100</h3><progress max="100" value="${c.mood}"></progress><p>民心达到 75，产量提高 10%；低于 35，产量降低 10%。寒潮结束时已部署应对 +4，未部署 −6。</p></section>
    <section><h3>公共工程</h3>${civicRow('修缮街道','木材 −120 · 学识 −20 · 民心 +8',civBtn('repair','','修缮',S.res.wood<120||c.lore<20,'ghost'))}
    <h3>文明纪事</h3>${c.record.map(text=>`<p>${text}</p>`).join('')||'<p>第一日，幸存者捧着一盏煤油灯，在冰湖边选定了新家的位置。</p>'}
    ${civicRow('北境遗址',`本季已探索 ${Object.keys(c.season.sites).length} / ${Object.keys(civicSites).length}`,civBtn('atlas','','查看地图',false,'ghost'))}</section></div>`;
}
function researchCost(id) { return (sciences[id][3]?35:15)*(science(id)+1); }
function renderResearch() {
  return `<p>建造、带回物资、完成远征路段与议事都能积累学识。每条分支的首项研究达到 1 级后解锁下一项。</p><div class="research">${['works','survey','school'].map((root,i)=>`<section><h3>${['工业','交通','人文'][i]}</h3>${Object.entries(sciences).filter(([k,d])=>k===root||d[3]===root).map(([id,[name,desc,max,pre]])=>{
    const cost=researchCost(id), full=science(id)>=max, locked=pre&&!science(pre);
    return `<article>${trailIcon(['cog','compass','book-open'][i])}<strong>${name}　${science(id)}/${max}</strong><small>每级${desc}</small>${civBtn('research',id,full?'已完成':locked?'前置未完成':`${cost} 学识`,full||locked||S.civ.lore<cost)}</article>`;
  }).join('')}</section>`).join('')}</div>`;
}
function renderLord() {
  const c=S.civ;
  return `<h3>领主 Lv.${lordLevel()}　·　可用天赋 ${freePoints()}</h3><progress value="${Math.min(900,c.xp+60)}" max="900"></progress><p>${lordLevel()===15?'领主已满级':`距离下一级还需 ${60-c.xp%60} 经验`}。每积累 1 点活动学识获得 2 经验，每级获得 1 点天赋。</p>
    ${Object.entries(talents).map(([id,[name,desc]])=>civicRow(`${name}　${talent(id)}/5`,`每级${desc}`,civBtn('talent',id,'投入 1 点',!freePoints()||talent(id)>=5))).join('')}
    ${civicRow('重新分配','返还全部天赋点',civBtn('resetSkills','','重置',freePoints()===lordLevel(),'ghost'))}`;
}
function renderSeason() {
  const c=S.civ, s=c.season, [title,...keys]=campaign();
  const hours=Math.ceil((c.origin+s.n*seasonLength-now())/3600000);
  return `<h3>第 ${s.n} 赛季 · ${title}</h3><p>剩余 ${Math.ceil(hours/24)} 天　·　北境勋章 ${c.medals} 枚</p><p>每 14 天轮换挑战与遗址，保留永久成长。完成并领取全部挑战，额外获得 1 枚勋章和 80 霜币。</p>${keys.map(id=>{
    const [name,info,goal]=challenges[id], count=s.counts[id]||0, done=s.claimed.includes(id);
    return civicRow(name,`${info}　${Math.min(count,goal)}/${goal}`,civBtn('prize',id,done?'已领取':'领取 30 霜币',done||count<goal));
  }).join('')}`;
}

const civicSites = {
  30:['冰下邮局','信箱里塞着没有地址的明信片，落款是二十年前的今天。','复原邮路','投递家书'],
  50:['风琴塔','每当东风穿过塔顶，冰湖就会响起和弦。','记录风向','举办音乐会'],
  22:['玻璃温室','一株麦苗在没有阳光的地下抽穗了。','培育种子','分享麦穗'],
  42:['翻覆的雪车','货箱底部压着一册手绘的山口地图。','复刻地图','归还遗物'],
  12:['云顶哨所','生锈的望远镜仍对着一座孤岛。岛上有烟。','标注航道','送去补给'],
  68:['沉没的剧院','幕布底下藏着一卷从未放映的胶片。','修复底片','露天放映'],
  8:['无名天文台','一张星图上，故乡的坐标被人用红线圈起。','校准星盘','向故乡报平安'],
  72:['白鲸港','一艘破冰船被冻在离港前的最后一刻，汽笛尚能发声。','拆检引擎','吹响归港号'],
};
function uncharted(i) { return civicSites[i] && revealed(i) && !S.civ.season.sites[i]; }
function visibleSites() { return Object.keys(civicSites).filter(uncharted); }
function siteList() {
  const sites=visibleSites();
  return `<header><h2>遗址勘探</h2><span>本季 ${Object.keys(S.civ.season.sites).length}/8</span></header>${sites.map(i=>civicRow(civicSites[i][0],`距离 ${tileDist(i)} 格`,civBtn('site',i,'调查'))).join('')||'<p class="dim">当前视野已勘探完毕。升级瞭望塔或研究星图可扩大视野。</p>'}`;
}
const biographies = {
  aila:['失落的王冠','王冠上的宝石早已不见，内圈却刻满了流亡者的名字。艾拉问，应该把它留在哪里？','陈列在议会','交给遗属','每次议会开场，她都会读出一个名字。','春天，遗属把王冠熔成了八十枚小小的戒指。'],
  brok:['炉心的回音','布洛克在旧熔炉里发现了师父留下的铜片，上面刻着两套互相矛盾的图纸。','试造新炉','修复旧炉','新炉点燃时，铜片上的墨迹显出了第三套图纸。','老炉子又发出熟悉的嗡鸣。布洛克在旁边睡了十年来第一个好觉。'],
  kaya:['蓝羽的方向','卡娅在雪地里找到了妹妹留下的蓝羽。脚印在岔路口分成两行。','追向山口','留在路口等候','山口没有人，只有一串新系上的蓝羽，指向北方。','第三个清晨，有人从背后捂住了她的眼睛。'],
  hok:['空白病历','霍克的病历本里有一页始终空着。那是他没能赶到的村庄。','重访村庄','开办医校','雪下还有一间地窖，墙上的刻痕记着村民迁走的日子。','第一名毕业生来自那个村庄。她替他补上了那一页。'],
  borg:['门的另一边','博格守着一扇早已没有城墙相连的门。门背后是他儿子的身高线。','迁入新城','保留原址','新城的孩子们争先恐后地把自己的名字刻上了门框。','门成了雪原上的路标。每年都有旅人来这里量身高。'],
  duk:['点名册','杜克每天清晨都会念出失踪者的名字。副手说，队伍已经太久没有人应答。','寻找旧队','招募新人','山谷深处传来一声迟到了两年的“到”。','新人们每人认领一个名字，替老队员给家人写信。'],
  finn:['一分钱的宝藏','芬恩的背包里只有一枚旧硬币和一张永不过期的车票。他愿意拿一样换一顿热饭。','收下硬币','收下车票','硬币恰好能启动车站的自动售票机。第二张车票慢慢吐了出来。','列车长在背面补了一行字：持票者可携一位朋友同行。'],
  rena:['北辰号的旗','蕾娜从海冰下拉起北辰号的旧旗。旗角缝着一把小钥匙。','打开船长室','交给水手长','舱里放着八封未寄的信，每一封都写给未来的舰长。','老水手打开一只八音盒。沉船那夜的旋律重新响了起来。'],
};
const equipment={coat:['雪绒护衣','减伤 +3%'],pack:['雪橇行囊','负重 +10%']};
function heroChronicle(d,owned) {
  return `<div class="civ-hero">${civBtn('story',d.id,biographies[d.id][0],false,'ghost')}${civBtn('forge',d.id,owned?'装备锻造':'招募后锻造',!owned)}</div>`;
}
function showStory(id) {
  const h=heroById(id), d=heroDef(id), story=biographies[id], tale=S.civ.tales[id];
  let actions='<p>招募后可决定故事走向。</p>';
  if(tale) actions=`<p>你的选择：${story[tale.choice+2]}</p>`+(h.lv<3?'<p>英雄达到 3 级解锁后记</p>':`<p>${story[tale.choice+4]}</p>${civBtn('ending',id,tale.done?'已珍藏':'珍藏 · 霜币 +30',tale.done)}`);
  else if(h) actions=`<p>选择将永久写入传记。</p>${civicRow(story[2],'学识 +20',civBtn('choiceA',id,'选择'))}${civicRow(story[3],'民心 +10',civBtn('choiceB',id,'选择'))}`;
  openModal(`<section class="story-page">${portrait(d)}<small>${d.name}　/　个人传记</small><h3>${story[0]}</h3><p>${story[1]}</p>${actions}</section>`);
}
function forgeCost(level) { return {iron:10*(level+1),wood:30*(level+1)}; }
function showForge(id) {
  openModal(`<h3>${heroDef(id).name} · 锻造</h3><p class="msub">锻造后自动装备，随英雄出征生效。库存：铁矿 ${fmt(S.res.iron)}，木材 ${fmt(S.res.wood)}</p>${Object.entries(equipment).map(([key,[name,effect]])=>{
    const lv=gearLevel(id,key), cost=forgeCost(lv);
    return civicRow(`${name}　${lv}/5`,`每级${effect}${lv<5?`<br>铁矿 ${cost.iron} · 木材 ${cost.wood}`:''}`,civBtn(key,id,lv===5?'已满级':lv?'强化':'锻造',lv===5||!canPay(cost)));
  }).join('')}`);
}
function chronicle(text) {
  S.civ.record.unshift(`第 ${clockPhase().day} 日 · ${text}`);
  S.civ.record.length=Math.min(5,S.civ.record.length);
}
function civicAction({op,id}) {
  rolloverSeason();
  const c=S.civ, s=c.season, hero=heroById(id);
  let refresh;
  switch(op) {
    case 'tab': S.view='civ'; M.civTab=id; $('#view').scrollTop=0; break;
    case 'atlas': S.view='world'; S.realm.tab='wilds'; M.filter='sites'; break;
    case 'repair':
      if(c.lore<20||!canPay({wood:120})) return;
      pay({wood:120}); c.lore-=20; changeMood(8);
      s.counts.build=(s.counts.build||0)+1;
      chronicle('街道修缮完工 · 民心回升'); break;
    case 'vote': {
      if(now()<c.nextVote) return;
      const issue=councils[c.acts%councils.length], care=id==='care';
      if(care && !canPay({food:60})) return toast('食物不足');
      if(care) pay({food:60}); else c.lore+=20;
      changeMood(care?15:-5); civicProgress('vote');
      chronicle(issue[0]+' · '+issue[care?3:2]);
      c.acts++; c.nextVote=now()+civicDay;
      break;
    }
    case 'research': {
      const [, ,max,pre]=sciences[id], cost=researchCost(id);
      if(science(id)>=max || (pre&&!science(pre)) || c.lore<cost) return;
      c.lore-=cost; c.tech[id]=science(id)+1;
      toast(`${sciences[id][0]} · 研究完成`,'gold'); break;
    }
    case 'talent':
      if(!freePoints()||talent(id)>=5) return;
      c.skills[id]=talent(id)+1; break;
    case 'resetSkills': c.skills={}; break;
    case 'prize':
      if(!campaign().slice(1).includes(id)||s.claimed.includes(id)||!(s.counts[id]>=challenges[id][2])) return;
      s.claimed.push(id); S.frontier.coins+=30;
      if(s.claimed.length===4) { c.medals++; S.frontier.coins+=80; toast('全季达成 · 勋章 +1 · 霜币 +110','gold'); }
      else toast('霜币 +30','gold');
      break;
    case 'site': {
      if(!uncharted(id)) return;
      const [title,body,study,care]=civicSites[id];
      return openModal(`<section class="story-page"><div class="site-image"></div><small>北境考察　/　距离 ${tileDist(id)} 格</small><h3>${title}</h3><p>${body}</p>${civicRow(study,'学识 +20 · 铁矿 +15',civBtn('study',id,'调查'))}${civicRow(care,'学识 +5 · 民心 +8 · 霜币 +15',civBtn('assist',id,'帮助'))}</section>`);
    }
    case 'study': case 'assist':
      if(!uncharted(id)) return;
      s.sites[id]=op; civicProgress('site');
      if(op==='study') { c.lore+=15; gainRes({iron:15}); } else { changeMood(8); S.frontier.coins+=15; }
      chronicle(civicSites[id][0]+' · '+civicSites[id][op==='study'?2:3]);
      closeModal(); toast('遗址已记入文明纪事','gold'); break;
    case 'story': return showStory(id);
    case 'choiceA': case 'choiceB':
      if(!hero||c.tales[id]) return;
      c.tales[id]={choice:op==='choiceA'?0:1};
      if(op==='choiceA') c.lore+=20; else changeMood(10);
      chronicle(biographies[id][0]+' · '+biographies[id][2+c.tales[id].choice]);
      refresh=showStory; break;
    case 'ending':
      if(!hero||hero.lv<3||!c.tales[id]||c.tales[id].done) return;
      c.tales[id].done=true; S.frontier.coins+=30; refresh=showStory; break;
    case 'forge': if(hero) showForge(id); return;
    case 'coat': case 'pack': {
      const lv=gearLevel(id,op), cost=forgeCost(lv);
      if(!hero||lv>=5||!canPay(cost)) return;
      pay(cost); c.gear[id] ||= {}; c.gear[id][op]=lv+1;
      refresh=showForge; break;
    }
    default: return;
  }
  renderAll(); save(); if(refresh) refresh(id);
}
