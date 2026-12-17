'use strict';

const previousSave='frostEraBeforeImport';
let pendingSave=null;
function migrateSave(d) {
  const fresh=newGame();
  for(const key of ['frontier','civ','realm','legends','weather']) d[key]=Object.assign(fresh[key],d[key]);
  return Object.assign(fresh,d);
}
function archiveControls() {
  pendingSave=null;
  let backup=false;
  try {backup=!!localStorage.getItem(previousSave);}catch {}
  return `<div class="mactions"><button class="btn gold" data-act="archive" data-op="export">导出存档</button><button class="btn ghost" data-act="archive" data-op="import">导入存档</button></div>
    <p class="msub">存档保存在当前浏览器。离线收益上限为 2 小时。</p>${backup?'<button class="btn sm ghost" data-act="archive" data-op="restore">恢复导入前进度</button>':''}`;
}
function validateArchive(text) {
  // Imported strings also appear in HTML attributes and text nodes.
  const raw=JSON.parse(text,(key,value)=>{
    if(['__proto__','prototype','constructor'].includes(key)||/[<>"'&`]/.test(key)||
      (typeof value==='string'&&(/[<>"'&`]/.test(value)||value.length>2048))||
      (typeof value==='number'&&(!Number.isFinite(value)||Math.abs(value)>1e15))) throw Error();
    return value;
  });
  if(raw.v!==1||raw.hookDone!==true||raw.slots?.length!==12||raw.world?.length!==81||raw.world[40]?.type!=='city'||raw.slots[0]?.b!=='furnace') throw Error();
  const d=migrateSave(raw);
  const nat=n=>Number.isSafeInteger(n)&&n>=0;
  if(!nat(d.quest)||d.quest>QUESTS.length||!nat(d.lastSeen)||!Object.hasOwn(seasons,d.weather.phase)||
    !['city','world','expedition','heroes','quests','store','civ'].includes(d.view)||
    Object.keys(RES).some(k=>!Number.isFinite(d.res[k])||d.res[k]<0)||
    d.slots.some(s=>s&&(!Object.hasOwn(BUILDINGS,s.b)||!nat(s.lv)||s.lv<1||s.lv>10))||
    d.heroes.some(h=>!heroDef(h.id)||!nat(h.lv)||h.lv<1)||!Array.isArray(d.marches)||
    d.world.some(t=>!Object.hasOwn(terrainNames,t.type)||(t.type==='beast'&&!BEASTS[t.lv])||(t.type==='res'&&!Object.hasOwn(RES,t.rk)))||
    !d.marches.every(m=>nat(m.tile)&&m.tile<81&&['out','work','back'].includes(m.phase)&&Number.isFinite(m.tEnd))||
    !Number.isFinite(d.workshopProg)||d.workshopProg<0||!nat(d.speedups)||!nat(d.tokens)||!nat(d.xp)||
    !d.realm.journeys.every(j=>neighbors[j.id]&&j.cargo&&Number.isFinite(j.end))||!nat(d.legends.dust)) throw Error();
  if(d.upg&&(!Object.hasOwn(BUILDINGS,d.upg.b)||!nat(d.upg.slot)||d.upg.slot>=12)) throw Error();
  if(d.legends.duel&&(!bosses[d.legends.duel.i]||!heroDef(d.legends.duel.id))) throw Error();
  // Exercise the view models without changing the live DOM, queues or local save.
  const current=S,ui=M;
  try {
    S=d;M={batch:10};
    renderCity();renderHeroes();renderWilds();renderCiv();renderExpedition();renderStore();
    renderQuests();renderLand();renderDiplomacy();renderWonders();renderTrial();renderHonors();renderGuild();
  } finally {S=current;M=ui;}
  return d;
}
function previewArchive(text) {
  pendingSave=null;
  try {
    const d=validateArchive(text);
    pendingSave=d;
    openModal(`<h3>确认替换进度</h3><p class="msub">存档时间：${new Date(d.lastSeen).toLocaleString()}</p>
      ${civicRow('当前进度',`熔炉 ${furnaceLv()} 级 · 英雄 ${S.heroes.length} · 主线 ${S.quest}`,'')}
      ${civicRow('导入进度',`熔炉 ${d.slots[0].lv} 级 · 英雄 ${d.heroes.length} · 主线 ${d.quest}`,'')}
      <p class="ledger">当前进度会备份到本浏览器，替换上一次备份。</p><div class="mactions"><button class="btn ghost" data-act="closeModal">取消</button><button class="btn gold" data-act="archive" data-op="apply">确认导入</button></div>`);
  } catch {toast('存档无效或版本不兼容，当前进度未改变','bad');}
}
function archiveAction(op) {
  if(op==='export') {
    save();const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));
    link.download=`FrostEra-${localDay()}-${now()}.json`;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  } else if(op==='import') {
    const picker=document.createElement('input');picker.type='file';picker.accept='.json,application/json';
    picker.onchange=async()=>{
      const file=picker.files[0];if(!file) return;
      if(file.size>1024*1024) return toast('存档超过 1 MB','bad');
      try {previewArchive(await file.text());}catch {toast('读取存档失败','bad');}
    };
    picker.click();
  } else if(op==='restore') previewArchive(localStorage.getItem(previousSave));
  else if(op==='apply'&&pendingSave) {
    try {
      localStorage.setItem(previousSave,JSON.stringify({...S,lastSeen:now()}));
      localStorage.setItem(SAVE_KEY,JSON.stringify(pendingSave));
      wiping=true;location.reload();
    }catch {toast('浏览器存储空间不足，未导入','bad');}
  }
}
