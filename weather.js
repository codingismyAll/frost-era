'use strict';

const seasons = {
  warning: { seconds:45, name:'寒潮预警', icon:'wind', next:'storm', until:'暴雪抵达' },
  storm: { seconds:60, name:'极地暴雪', icon:'cloud-snow', next:'clear', until:'风雪停歇' },
  clear: { seconds:135, name:'雪后晴空', icon:'sun', next:'warning', until:'下一轮预警' },
};
const relief = {
  heat: { name:'增压供暖', icon:'flame', cost:{coal:12}, rate:1, reward:{xp:120}, prize:'英雄经验 +120' },
  shelter: { name:'开放避难所', icon:'house', cost:{food:40}, rate:.8, reward:{tokens:1}, prize:'招募令 +1' },
};

function newWeather() {
  return { phase:'warning', remaining:seasons.warning.seconds, round:1, plan:null, last:null };
}

function weatherRate() {
  const w = S.weather;
  return w.phase === 'storm' ? (relief[w.plan]?.rate ?? .5) : 1;
}

// Only foreground production consumes weather time. Offline income is unchanged.
function tickWeather(dt) {
  const w = S.weather;
  w.remaining -= dt;
  if (w.remaining > 0) return;
  w.phase = seasons[w.phase].next;
  w.remaining = seasons[w.phase].seconds;
  const production = $('#production');
  if (production) production.innerHTML = productionRows(S.slots[production.dataset.slot]);
  if (w.phase === 'clear') {
    progressContract('weather');
    const plan = relief[w.plan];
    if (plan) applyReward(plan.reward);
    w.last = { round:w.round, plan:w.plan };
    w.plan = null;
    toast('风雪停歇 · ' + (plan ? plan.prize : '生产已恢复'), 'gold');
    chime(392, 1.8);
  } else if (w.phase === 'warning') {
    w.round++;
    toast(`寒潮预警 · ${w.remaining} 秒后暴雪抵达`, 'gold');
  } else {
    toast(`暴雪抵达 · 资源产量 ${weatherRate()*100}%`, w.plan ? 'gold' : 'bad');
    chime(98, 2);
  }
  save();
}

function prepareWeather(key) {
  const w = S.weather, plan = relief[key];
  if (!plan || w.phase === 'clear' || w.plan || !canPay(plan.cost)) return;
  pay(plan.cost);
  w.plan = key;
  save();
  closeModal();
  renderAll();
  toast(plan.name + ' · 本轮部署完成', 'good');
}

function openForecast() {
  openModal('<section id="weather-report" role="dialog" aria-label="寒潮应对"></section>');
  renderWeather();
}

function weatherBody(w) {
  const plan = relief[w.plan];
  if (w.phase === 'clear') {
    const result = relief[w.last?.plan];
    return `<h3>第 ${w.round} 次寒潮已结束</h3><p>${result ? result.name+' · '+result.prize+'，已入账' : '居民已返回岗位，所有资源恢复正常生产。'}</p>
      <button class="btn gold" data-act="closeModal">返回城市</button>`;
  }
  if (plan) return `<h3>${plan.name} · 已部署</h3><p>本轮暴雪期间资源产量 ${plan.rate*100}%。风雪停歇后，${plan.prize}。</p>
    <button class="btn gold" data-act="closeModal">返回城市</button>`;
  return `<p>北坡的风雪正越过城墙。暴雪持续 ${seasons.storm.seconds} 秒，未部署时资源产量减半。每轮可选一项，风雪停歇后发放奖励。</p>
    ${Object.entries(relief).map(([key, choice]) => {
      const [res, amount] = Object.entries(choice.cost)[0];
      return `<button class="measure" data-act="prepare" data-plan="${key}"><img src="assets/${choice.icon}.svg" alt=""><span><strong>${choice.name}</strong><small>产量 ${choice.rate*100}% · ${choice.prize}</small></span><b>${RES[res].name} ${amount}</b></button>`;
    }).join('')}<button class="defer" data-act="closeModal">暂不部署</button>`;
}

function renderWeather() {
  const w = S.weather, stage = seasons[w.phase], plan = relief[w.plan];
  const seconds = Math.ceil(w.remaining);
  const time = `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
  const cold = w.phase === 'warning' ? 1-w.remaining/stage.seconds : w.phase === 'storm' ? 1 : Math.max(0,1-(stage.seconds-w.remaining)/15);
  const temp = -18 - furnaceLv()*4 - Math.round(20*cold);
  const app = $('#app');
  app.dataset.weather = w.phase;
  app.classList.toggle('needs-relief', !w.plan && w.phase !== 'clear');
  const hud = $('#forecast');
  if (hud) {
    const status = plan ? plan.name : w.phase === 'clear' ? '寒潮简报' : '部署应对';
    hud.innerHTML = `<img src="assets/${stage.icon}.svg" alt=""><strong>${temp}°C</strong><span>${stage.name}　${time}<small>${status}</small></span><img src="assets/chevron-right.svg" alt="">`;
    hud.style.setProperty('--remaining', w.remaining/stage.seconds*100+'%');
  }
  const report = $('#weather-report');
  if (report) {
    // Preserve focused choices while the countdown and resource balances change.
    if (report.dataset.stage !== w.phase) {
      report.dataset.stage = w.phase;
      report.innerHTML = `<div class="storm-art"><span>北境避难所　/　第 ${w.round} 次寒潮</span><h2>${stage.name}</h2><time></time></div>${weatherBody(w)}`;
    }
    report.querySelector('time').textContent = `${stage.until}　${time}　·　${temp}°C`;
    for (const button of report.querySelectorAll('.measure')) {
      button.disabled = !canPay(relief[button.dataset.plan].cost);
      button.title = button.disabled ? '库存不足' : '确认部署';
    }
  }
  cityAtmosphere(S.view === 'city', cold);
}

// Points are measured on the square city artwork, before CSS cover cropping.
const streets = [
  [309,640,329,410], [410,500,373,405], [123,450,229,372],
  [466,327,607,360], [499,238,610,179], [194,279,65,274],
];
const cityCanvas = document.querySelector('#city-effects');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let cityFrame = 0, lastPaint = 0, intensity = 0;

function cityAtmosphere(active, cold) {
  intensity = cold;
  if (windLevel) windLevel.gain.setTargetAtTime(.8 + cold * 1.2, audio.currentTime, .6);
  if (!active || document.hidden || reducedMotion.matches) {
    cancelAnimationFrame(cityFrame);
    cityFrame = 0;
  } else if (!cityFrame) cityFrame = requestAnimationFrame(paintCity);
}

function paintCity(ts) {
  cityFrame = requestAnimationFrame(paintCity);
  if (ts-lastPaint < 1000/30) return;
  lastPaint = ts;
  const width = innerWidth, height = innerHeight, side = Math.max(width,height);
  if (cityCanvas.width !== width || cityCanvas.height !== height) {
    cityCanvas.width = width;
    cityCanvas.height = height;
  }
  const ctx = cityCanvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate((width-side)/2, (height-side)*.19);
  ctx.scale(side/680, side/680);
  const glow = (x,y,r,color) => {
    const gradient = ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,'transparent');
    ctx.fillStyle = gradient;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  };
  for (let i=0; i<20; i++) {
    const age = (ts/4800 + i/20)%1;
    glow(348 + age*(28+intensity*74) + 5*Math.sin(age*14+i), 127-age*150,
      10 + age*32, `rgba(42,51,60,${.35*(1-age)})`);
  }
  ctx.globalCompositeOperation = 'lighter';
  const heat = S.weather.plan === 'heat' ? 1.5 : 1;
  glow(347,134,heat*(33+3*Math.sin(ts/195)),'#ff6900ab');
  glow(358,282,heat*(35+3*Math.cos(ts/216)),'#ff680076');
  ctx.globalCompositeOperation = 'source-over';
  streets.forEach(([x,y,x2,y2],i) => {
    const t = (ts/(22000+i*1800)+i*.37)%1;
    const p = i%2 ? t : 1-t;
    x += (x2-x)*p;
    y += (y2-y)*p + Math.sin(ts/105+i)*.4;
    ctx.fillStyle = '#101b28';
    ctx.beginPath();
    ctx.ellipse(x,y,1.5,3.3,0,0,2*Math.PI);
    ctx.fill();
    glow(x+2,y,6,'#ff9920a6');
    ctx.fillStyle = '#ffdf91';
    ctx.fillRect(x+1.5,y-1,1.4,1.6);
  });
  ctx.restore();

  ctx.fillStyle = `rgba(138,188,219,${intensity*.21})`;
  ctx.fillRect(0,0,width,height);
  ctx.strokeStyle = `rgba(237,248,255,${intensity*.49})`;
  ctx.beginPath();
  for (let i=0; i<Math.min(1000,width)*intensity; i++) {
    const speed = .28+(i%9)*.055;
    const x = width+25 - (ts*speed + i*379.17)%(width+50);
    const y = (ts*speed*.49 + i*103.23)%(height+30)-15;
    ctx.moveTo(x,y);
    ctx.lineTo(x-speed*25*intensity,y+speed*12*intensity);
  }
  ctx.stroke();
}
