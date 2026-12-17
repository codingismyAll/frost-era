'use strict';

const districtSheet = new Image();
districtSheet.onload=paintDistricts;
districtSheet.src='assets/city.webp';
// Silhouettes in the city's 680-unit coordinate system, anchored at ground level.
const structures = {
  hall:[531,324,'M499 316L502 284 517 279 557 282 562 297 559 322 519 324Z'],
  lodge:[379,540,'M355 530L354 484 369 475 378 457 396 474 404 535 377 540Z'],
  mill:[159,357,'M133 302L148 283 174 289 185 341 165 360 148 356Z'],
  spire:[536,162,'M518 154L522 112 532 103 540 76 549 104 557 120 553 153 538 163Z'],
  barn:[484,501,'M432 402L453 386 506 428 534 468 527 487 484 504 469 472Z'],
  core:[345,331,'M298 298L301 211 311 179 311 143 319 124 342 115 365 118 375 129 377 154 377 188 391 224 395 300 374 323 332 331Z'],
};
const districts={
  furnace:['core','火种守夜人正在交班。','炉膛里传来均匀的轰鸣。'],
  lumber:['mill','伐木工在雪道边码放松木。','最后一车木料正运往仓库。'],
  hunter:['lodge','屋檐下挂满了风干的食物。','窗台上留着一碗热汤。'],
  house:['lodge','孩子们沿着屋檐堆起雪堡。','窗帘后传来轻声的摇篮曲。'],
  warehouse:['barn','商队正在清点今日的物资。','库房的铜锁结了一层霜。'],
  tower:['spire','哨兵正向远方的车队打旗语。','镜面灯扫过山谷。'],
  workshop:['mill','蒸汽机带动整排皮带轮。','学徒在灯下装配最后一只钟表。'],
  coalmine:['barn','煤车沿着窄轨慢慢爬升。','矿灯次第亮起，夜班下井了。'],
  ironmine:['mill','铁矿石正被装进木箱。','换班的汽笛响彻矿区。'],
  altar:['spire','旅人把远方的故事带进大厅。','壁炉前的吟游诗人唱起旧歌。'],
  barracks:['hall','新兵沿着外环雪道晨跑。','值夜的小队正在换岗。'],
  hospital:['hall','医护员在窗边晾晒白床单。','医师提着灯巡过每间病房。'],
};
function districtTier(lv) { return lv>=5?3:lv>=3?2:1; }
function districtArt(b,lv,working,detail=false) {
  if(b==='furnace'&&!detail) return `<i class="core-sparks tier${districtTier(lv)}" aria-hidden="true"></i>`;
  return `<span class="district ${working?'scaffold':''}" aria-hidden="true"><canvas width="312" height="234" data-house="${b}" data-level="${lv}"></canvas><i></i></span>`;
}
function districtHeader({b,lv}) {
  const tier=districtTier(lv), night=clockPhase().phase===3;
  return `<div class="district-head">${districtArt(b,lv,false,true)}<div><small>${['','初建','扩建','繁荣'][tier]}　/　Lv.${lv}</small><h3>${BUILDINGS[b].name}</h3><p>${districts[b][night?2:1]}</p></div></div>`;
}
function paintDistricts() {
  if(!districtSheet.naturalWidth) return;
  for(const canvas of document.querySelectorAll('canvas[data-house]')) {
    const ctx=canvas.getContext('2d'), b=canvas.dataset.house, level=Number(canvas.dataset.level);
    const tier=districtTier(level), shape=districts[b][0];
    ctx.save(); ctx.scale(3,3);
    function place(key,x,y,scale) {
      const [cx,cy,path]=structures[key];
      ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale); ctx.translate(-cx,-cy);
      ctx.clip(new Path2D(path)); ctx.drawImage(districtSheet,0,0,680,680); ctx.restore();
    }
    ctx.fillStyle='#0a152bad'; ctx.beginPath();ctx.ellipse(52,67,36,6,0,0,Math.PI*2);ctx.fill();
    if(tier>=2) place('lodge',28,62,.54);
    if(tier>=3) place('spire',77,60,.67);
    const size={hall:1.05,lodge:.64,mill:.69,spire:.68,barn:.47,core:.285}[shape];
    place(shape,52,69,size*(.97+.035*tier));
    if(b==='hospital') { ctx.fillStyle='#fff6de';ctx.fillRect(45,43,14,14);ctx.fillStyle='#bc4535';ctx.fillRect(50,45,4,10);ctx.fillRect(47,48,10,4); }
    if(b==='lumber'||b==='warehouse') for(let i=0;i<5;i++) {
      ctx.fillStyle='#593b28';ctx.fillRect(20+i*4,61-i%2*3,12,4);
      ctx.fillStyle='#d2a870';ctx.beginPath();ctx.arc(20+i*4,63-i%2*3,2,0,7);ctx.fill();
    }
    if(!level) ctx.clearRect(0,0,104,47);
    ctx.restore();
  }
}

function paintResidents(ctx,ts,glow) {
  const night=clockPhase().phase===3;
  const count=Math.max(3,Math.round((6+Math.min(12,S.survivors/2)+lvOf('house'))*(night?.6:1)*(1-.48*intensity)));
  for(let i=0;i<count;i++) {
    const [ax,ay,bx,by]=streets[i%streets.length];
    const t=(ts/(16000+i%5*1250)+i*.38196)%2;
    const p=Math.min(1,(1-Math.abs(1-t))*1.14), dir=t<1?1:-1;
    const x=ax+(bx-ax)*p,y=ay+(by-ay)*p;
    const walk=p===1?0:Math.sin(ts/125+i*3), cart=i%4===1;
    const angle=Math.atan2((by-ay)*dir,(bx-ax)*dir);
    ctx.save();ctx.translate(x,y);ctx.scale(.67+y/1450,.67+y/1450);
    ctx.fillStyle='#0b152a77';ctx.beginPath();ctx.ellipse(1,0,4,1.4,0,0,7);ctx.fill();
    if(cart) {
      ctx.save();ctx.rotate(angle);ctx.fillStyle='#482c1f';ctx.fillRect(-15,-3,10,6);
      ctx.fillStyle='#bb8a55';ctx.fillRect(-14,-2,8,4);ctx.fillRect(-6,-.45,6,.9);
      ctx.fillStyle='#573c31';ctx.fillRect(-11,-3,1,6);ctx.restore();
    }
    ctx.scale(Math.cos(angle)<0?-1:1,1);
    ctx.fillStyle='#09151d';ctx.fillRect(-2+walk,-4,1.7,4);ctx.fillRect(.4-walk,-4,1.7,4);
    ctx.translate(0,Math.abs(walk)*.7);
    ctx.fillStyle=['#9d3f24','#254156','#81552b','#293035'][i%4];ctx.fillRect(-2.3,-8,4.6,5.7);
    ctx.fillStyle='#16202b';ctx.beginPath();ctx.arc(0,-8.5,2.3,0,7);ctx.fill();
    ctx.fillStyle='#f7cca1';ctx.fillRect(.2,-9,1.8,1.7);
    if(night||i%3===0) { glow(3,-4,9,'#ff9d2fbd');ctx.fillStyle='#ffe792';ctx.fillRect(2.5,-5,1.6,2); }
    ctx.restore();
  }
  const tier=districtTier(furnaceLv());
  for(let i=0;i<8*tier;i++) {
    const t=(ts/2200+i*.618)%1;
    ctx.fillStyle=`rgba(255,194,84,${1-t})`;
    ctx.fillRect(346+Math.sin(i*35)*14+t*(12+intensity*50),130-t*(30+i%6*6),1.3,1.8);
  }
  for(let i=0;i<4*tier;i++) {
    const a=i*Math.PI/(2*tier);
    glow(344+77*Math.cos(a),290+46*Math.sin(a),night?15:9,'#ff9f38aa');
  }
}

let portraitFrame=0;
function mountLivingView() {
  cancelAnimationFrame(portraitFrame);
  if(S.view==='city'||S.view==='store') paintDistricts();
  const canvas=$('.living-portrait');
  if(!canvas || reducedMotion.matches) return;
  const image=$('.featured .portrait'), ctx=canvas.getContext('2d');
  let target=0, tilt=0, last=0;
  canvas.onpointermove=e=>{target=e.offsetX/canvas.clientWidth-.5;};
  canvas.onpointerleave=()=>{target=0;};
  function draw(ts) {
    if(!canvas.isConnected || reducedMotion.matches) return;
    portraitFrame=requestAnimationFrame(draw);
    if(!image.naturalWidth || ts-last<40 || document.hidden) return;
    last=ts; tilt+=(target-tilt)*.1;
    const w=Math.round(canvas.clientWidth*1.4),h=Math.round(canvas.clientHeight*1.4);
    if(!w||!h) return;
    if(canvas.width!==w||canvas.height!==h) {canvas.width=w;canvas.height=h;}
    const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight)*1.055;
    const sw=w/scale,sh=h/scale, sx=(image.naturalWidth-sw)/2,sy=(image.naturalHeight-sh)*.28;
    const breath=Math.sin(ts/805), wind=Math.sin(ts/1460);
    // Keep the face rigid; vary the shoulder displacement gradually below the chin.
    for(let y=0;y<h;y+=4) {
      const t=y/h, shoulder=Math.max(0,1-Math.abs(t-.68)*3);
      const dx=sw*(tilt*.035*(1-t)+wind*.004), dy=sh*breath*(.003+.006*shoulder);
      ctx.drawImage(image,sx+dx,sy+y/scale+dy,sw,4/scale,0,y,w,4);
    }
    for(let i=0;i<23;i++) {
      const age=(ts/(4800+130*i)+i*.618)%1;
      ctx.fillStyle=`rgba(255,228,179,${Math.sin(age*Math.PI)*.72})`;
      ctx.beginPath();ctx.arc((i*149+age*57)%w,h*(1-age),1+i%3*.65,0,7);ctx.fill();
    }
  }
  portraitFrame=requestAnimationFrame(draw);
}
reducedMotion.addEventListener('change',mountLivingView);

const broadcasts=[
  {speaker:'kaya', title:'第三堆火', call:'我数了两遍。山口只有两堆火，可电台里那孩子一直在说第三堆。你看见了吗？',
    rescue:['跟着歌声走','找到了，是个把火柴全给了别人的小姑娘。她说，唱歌就不会睡着。','回程时，女孩从车窗探出头去。远处两堆火之间，第三堆火终于亮了。'],
    clue:['比对坐标','第三堆火在冰层下面，是被埋在旧隧道里的信号灯。','卡娅把旧隧道画进新地图。下一支队伍不用再翻过山口。']},
  {speaker:'rena', title:'第八张船票', call:'救生艇上只有七个名字。我手里却有八张船票。甲板下传来三声短响，像是有人在敲门。',
    rescue:['打开舱门','是北辰号的报务员。他抱着一只停了三十年的航海钟。','回城时，报务员把航海钟拨快了七分钟。那是船上每天留给迟到旅客的时间。'],
    clue:['回敲暗号','它又响了。不是人，是船底的自动测深仪，下面还有一层空舱。','蕾娜在空舱里找到了一卷录音带。沉入冰海之前，整船人唱完了最后一首歌。']},
  {speaker:'brok', title:'末班列车', call:'道岔冻住了。左边的候车室还有灯，右边是供电站。余热只够融开一条轨道。',
    rescue:['驶向站台','站长还在。他把每一张作废的车票都折成了纸船，摆满了候车室。','新站开通的清晨，站长把第一张车票递给了布洛克。这一次，车票没有终点。'],
    clue:['接通电网','仪表盘上多了一条线路。它绕过了车站，直通山顶那座废弃的天文台。','冰原入夜，铁路两侧的灯沿着山脊一盏盏亮起。布洛克终于看清了整座星图。']},
];
function radioScene(run,final=false) {
  const script=broadcasts[run.zone], decision=run.dispatch;
  if(!decision && (final||run.step<1||run.step>=regions[run.zone].length)) return '';
  const hero=heroDef(script.speaker);
  const line=decision?script[decision][final?2:1]:script.call;
  const choices=['rescue','clue'].map(key=>`<button class="btn ${key==='rescue'?'gold':'ghost'}" data-act="dispatchNote" data-id="${key}" ${run.hp<=1?'disabled':''}>${script[key][0]}<small>体力 −1 · ${key==='rescue'?'救援':'线索'} +1</small></button>`).join('');
  return `<aside class="transmission"><div class="radio-speaker">${portrait(hero)}<div><small>${hero.name.split('·')[1]}　/　${script.title}${final?' · 尾声':''}</small><p>${line}</p></div></div>${decision?'':`<div class="radio-options">${choices}</div>`}</aside>`;
}
function answerDispatch(key) {
  const r=S.frontier.run;
  if(!r||r.dispatch||r.hp<=1||r.step<1||r.step>=regions[r.zone].length||!['rescue','clue'].includes(key)) return;
  r.dispatch=key; r.hp--; r[key]++;
  chime(523,.45); save(); renderAll();
}
