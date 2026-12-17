'use strict';

// The same controls stay available in the prologue and the settlement.
const controls = document.querySelector('#controls');
const sound = document.querySelector('#sound');
const full = document.querySelector('#screen');
function control(button, icon, label) {
  button.firstElementChild.src = `assets/${icon}.svg`;
  button.title = label;
  button.setAttribute('aria-label', label);
}
full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { full.hidden = true; }
};
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) control(full, 'minimize', '退出全屏');
  else control(full, 'maximize', '全屏');
});

let audio, windLevel, enabled = false;
sound.hidden = !window.AudioContext;
function wind() {
  audio = new AudioContext();
  const buffer = audio.createBuffer(1, audio.sampleRate * 8, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = audio.createBufferSource(), filter = audio.createBiquadFilter();
  source.buffer = buffer;
  source.loop = true;
  filter.type = 'bandpass';
  filter.frequency.value = 340;
  filter.Q.value = 3;
  const gust = audio.createOscillator(), depth = audio.createGain();
  gust.frequency.value = .09;
  depth.gain.value = 150;
  gust.connect(depth).connect(filter.frequency);
  windLevel = audio.createGain();
  source.connect(filter).connect(windLevel).connect(audio.destination);
  gust.start();
  source.start();
}
function chime(freq, duration = .3) {
  if (!enabled) return;
  const note = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
  note.frequency.value = freq;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(.085, t + .015);
  gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
  note.connect(gain).connect(audio.destination);
  note.start();
  note.stop(t + duration);
}
sound.onclick = () => {
  if (!audio) wind();
  enabled = !enabled;
  if (enabled) {
    audio.resume();
    chime(220, 2); chime(330, 3);
    control(sound, 'volume-2', '关闭声音');
  } else {
    audio.suspend();
    control(sound, 'volume-x', '开启声音');
  }
};
document.addEventListener('visibilitychange', () => {
  if (enabled) document.hidden ? audio.suspend() : audio.resume();
});

const wolf = new Image();
wolf.src = 'assets/wolf.webp';
function paintCamp(ctx, f, ts) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.globalCompositeOperation = 'lighter';
  const light = ctx.createRadialGradient(0, -10, 0, 0, -10, 88 + Math.sin(ts / 81) * 7);
  light.addColorStop(0, '#ff8c23');
  light.addColorStop(.35, '#ff620046');
  light.addColorStop(1, '#ff510000');
  ctx.fillStyle = light;
  ctx.fillRect(-100, -110, 200, 200);
  for (let i = 0; i < 50; i++) {
    const t = (ts / 780 + i * .319) % 1;
    ctx.fillStyle = `rgba(255,${90 + i},20,${1-t})`;
    ctx.beginPath();
    ctx.arc(Math.sin(i * 31 + t * 4) * (12 - t * 6) + t * t * 14, -t * (i % 3 ? 42 : 72), 6 * (1-t), 0, 2*Math.PI);
    ctx.fill();
  }
  ctx.restore();
}
function advanceWolf(w, dt) {
  const distance = w.v * dt;
  w.x -= distance;
  w.pace = 26 + w.v * .21;
  w.stride = (w.stride + distance / (w.pace * w.size)) % 1;
}

// Joint masks in the original 92 x 48 pose. Overlap the fur at each joint.
const wolfBody = new Path2D('M0 0H61L59 13Q66 16 65 22Q64 27 57 27Q53 27 49 30Q41 35 33 32L27 30L18 27L0 23Z');
const wolfTail = new Path2D('M55 11H92V30L76 29L69 25L63 18Z');
const wolfLimbs = [
  [28,21,30,32,'M22 18Q32 10 35 20L33 34Q30 36 26 33L22 27Z'],
  [30,32,18,38,'M32 29L33 34L18 40Q15 40 17 36L27 30Z'],
  [18,38,14,44,'M16 37Q18 35 20 38L15 46L12 44Z'],
  [57,20,65,30,'M50 18Q57 10 64 17L68 28Q69 34 62 33L53 27Z'],
  [65,30,75,32,'M62 28L75 30C78 30 78 35 74 34L65 34Z'],
  [75,32,82,39,'M73 31Q75 28 77 31L84 38L81 41L73 34Z'],
  [14,44,11,46,'M12 43Q16 41 16 46L14 48H9V45Z'],
].map(([x,y,u,v,path])=>({x,y,length:Math.hypot(u-x,v-y),angle:Math.atan2(v-y,u-x),mask:new Path2D(path)}));

function wolfStep(phase, stance) {
  const u = Math.max(0,(phase-stance)/(1-stance));
  // Match ground velocity at both ends of the swing, including the loop seam.
  return { reach:phase-stance/2-u*u*(3-2*u), lift:Math.sin(Math.PI*u)**2 };
}

function paintWolf(ctx, w) {
  if (!wolf.naturalWidth) return;
  const cycle = w.stride * Math.PI * 2;
  const speed = Math.min(1,Math.max(0,(w.v-40)/77));
  const stance = .54 - .05*speed;
  const rise = -1.4 - (.38+.32*speed)*Math.cos(2*cycle-.16);
  const pitch = -.009*Math.cos(2*cycle-.6);
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.scale(w.size,w.size);
  ctx.translate(-46,-24);
  ctx.fillStyle = '#04162855';
  ctx.beginPath();
  ctx.ellipse(42,47,30,2.6,0,0,Math.PI*2);
  ctx.fill();

  function segment(i,x,y,u,v) {
    const b = wolfLimbs[i];
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.atan2(v-y,u-x));
    ctx.scale(Math.hypot(u-x,v-y)/b.length,1);
    ctx.rotate(-b.angle);
    ctx.translate(-b.x,-b.y);
    ctx.clip(b.mask);
    ctx.drawImage(wolf,0,0,92,48);
    ctx.restore();
  }
  function leg(rear, near) {
    const delay = ((near === w.lead) === rear ? .5 : 0) + (rear ? .045 : 0);
    const t = (w.stride + 1 - delay) % 1;
    const {reach,lift} = wolfStep(t,stance);
    const dx = reach*w.pace;
    const hip = rear ? 57 : 28;
    const top = 20 + rise + (hip-46)*pitch;
    const px = (rear ? 59 : 24) + dx;
    const py = (near ? 46 : 44.8) - lift*(4.8+2*speed);
    const knee = hip + dx*.42 + (rear ? -3-3*lift : 3-2*lift);
    const ky = top + 11.5 - lift*2 - dx*dx*.009;
    const ankle = px - dx*.24 + (rear ? 4 : 1.5) - (rear ? 0 : lift*4);
    const ay = py - (rear ? 8 : 6.5) + lift*1.3;
    const base = rear ? 3 : 0;
    segment(6,px,py-1,px-3+lift,py+1+lift);
    segment(base+2,ankle,ay,px,py-1);
    segment(base+1,knee,ky,ankle,ay);
    segment(base,hip,top,knee,ky);
  }
  leg(true,false); leg(false,false);
  ctx.save();
  ctx.translate(46,22+rise); ctx.rotate(pitch); ctx.translate(-46,-22);
  ctx.save();
  ctx.translate(59,16); ctx.rotate(.07*Math.sin(cycle-.9)-pitch); ctx.translate(-59,-16);
  ctx.clip(wolfTail); ctx.drawImage(wolf,0,0,92,48); ctx.restore();
  ctx.clip(wolfBody); ctx.drawImage(wolf,0,0,92,48);
  ctx.restore();
  leg(true,true); leg(false,true);
  ctx.restore();
}
