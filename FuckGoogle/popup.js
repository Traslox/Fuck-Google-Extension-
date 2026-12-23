'use strict';
const byId = id => document.getElementById(id);
const sites = {search:'Google Arama',youtube:'YouTube',store:'Chrome Web Store'};
const names = {tab:'AI Mode sekmesi',mode:'AI Mode düğmesi',rail:'AI yan paneli',chrome:'Chrome önerisi',
  callout:'Chrome önerisi',store:'Mağazanın Chrome önerisi',interrupt:'Kesinti bildirimi'};
const statusPill = byId('state');
const pauseButton = byId('pause');
let pageId;
let paused = false;

function unavailable() {
  statusPill.textContent = 'Erişim yok';
  statusPill.className = '';
  byId('site').textContent = 'Bu sekmede çalışmıyor';
  byId('detail').textContent = 'Google veya YouTube açıksa sayfayı yenile ve site erişimini kontrol et. Chromium, Chrome Web Store’da eklentilerin çalışmasını engelleyebilir.';
  byId('rules').hidden = pauseButton.hidden = byId('resumeHint').hidden = true;
}
function render(reply) {
  if (!reply || !sites[reply.site]) return unavailable();
  paused = reply.paused;
  statusPill.textContent = paused ? 'Duraklatıldı' : 'Etkin';
  statusPill.className = paused ? '' : 'on';
  byId('site').textContent = sites[reply.site];
  const matched = new Set(reply.rules.map(k => names[k]).filter(Boolean));
  byId('detail').textContent = paused ? 'Bu sayfadaki filtreler duraklatıldı.' :
    matched.size ? 'Bu sayfada gizlenenler' : 'Filtreler çalışıyor. Şu anda eşleşen bir öğe yok.';
  const list = byId('rules');
  list.textContent = '';
  for (const label of matched) {
    const row = document.createElement('li');
    row.textContent = label;
    list.appendChild(row);
  }
  list.hidden = paused || !matched.size;
  pauseButton.hidden = false;
  pauseButton.disabled = false;
  pauseButton.textContent = paused ? 'Filtreleri yeniden aç' : 'Bu sayfada duraklat';
  byId('resumeHint').hidden = !paused;
}
function request(message) {
  chrome.tabs.sendMessage(pageId, message, {frameId:0}, reply => {
    if (chrome.runtime.lastError) return unavailable();
    render(reply);
  });
}
pauseButton.addEventListener('click', () => {
  pauseButton.disabled = true;
  request({type:'sade-pause',paused:!paused});
});
chrome.tabs.query({active:true,currentWindow:true}, tabs => {
  if (chrome.runtime.lastError || !Number.isInteger(tabs?.[0]?.id)) return unavailable();
  pageId = tabs[0].id;
  request({type:'sade-status'});
});
