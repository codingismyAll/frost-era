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
function paintWolf(ctx, w) {
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.fillStyle = '#04162860';
  ctx.beginPath();
  ctx.ellipse(0, 23, 38, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(0, Math.sin(w.wob) * 3);
  ctx.rotate(.065 * Math.cos(w.wob));
  if (wolf.naturalWidth) ctx.drawImage(wolf, -46, -24, 92, 48);
  else { ctx.font = '36px serif'; ctx.fillText('🐺', -18, 12); }
  ctx.restore();
}
