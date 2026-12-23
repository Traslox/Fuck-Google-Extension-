'use strict';
const byId = id => document.getElementById(id);
const sites = {search:'Google Search',youtube:'YouTube',store:'Chrome Web Store'};
const names = {tab:'AI Mode tab',mode:'AI Mode buttons',rail:'AI sidebar',followup:'“Ask anything” box',
  chrome:'Chrome suggestion',callout:'Chrome suggestion',store:'Chrome suggestion',
  interrupt:'Interruption notice',shorts:'YouTube Shorts',playables:'YouTube Playables'};
const siteSwitch = byId('enabled');
const shortsSwitch = byId('shorts');
const playablesSwitch = byId('playables');
let page, prefs;
function render() {
  if (!prefs) return;
  shortsSwitch.checked = prefs.shorts;
  shortsSwitch.disabled = false;
  playablesSwitch.checked = prefs.playables;
  playablesSwitch.disabled = false;
  byId('playablesHint').textContent = !prefs.youtube ? 'Playables filtering is paused while YouTube is off.' :
    'Hide game shelves, cards and menu shortcuts.';
  byId('hint').textContent = !prefs.youtube ? 'Shorts filtering is paused while YouTube is off.' :
    'Hide Shorts and redirect Shorts links to YouTube Home.';
  if (page === undefined) return;
  const site = page?.site;
  const available = !!sites[site];
  const active = available && prefs[site];
  const state = byId('state');
  state.textContent = !available ? 'No access' : active ? 'On' : 'Off';
  state.className = active ? 'on' : '';
  byId('site').textContent = available ? sites[site] : 'Unavailable on this page';
  byId('siteRow').hidden = !available;
  siteSwitch.checked = active;
  siteSwitch.disabled = !available;
  const matches = new Set((page?.rules || [])
    .filter(k => (k !== 'shorts' && k !== 'playables') || prefs[k])
    .map(k => names[k]).filter(Boolean));
  byId('detail').textContent = !available ? 'Reload Google or YouTube to connect. Your browser may restrict access to the Chrome Web Store.' :
    !active ? 'Filtering is off for this site.' :
    matches.size ? 'Hidden on this page' : 'Filtering is on. No current matches.';
  const list = byId('rules');
  list.textContent = '';
  for (const label of matches) {
    const row = document.createElement('li');
    row.textContent = label;
    list.appendChild(row);
  }
  list.hidden = !active || !matches.size;
  byId('footerText').textContent = site === 'search' ?
    'AI Overviews and regular search stay visible.' :
    site === 'youtube' && active && page.interruptionSeen ? 'Interruption notice detected in this tab.' :
    'Your preferences stay on this device.';
}
function save(key, input) {
  input.disabled = true;
  byId('error').hidden = true;
  chrome.storage.local.set({[key]:input.checked}, () => {
    if (chrome.runtime.lastError) byId('error').hidden = false;
    else prefs[key] = input.checked;
    render();
  });
}
siteSwitch.addEventListener('change', () => {
  if (page && sites[page.site]) save(page.site,siteSwitch);
});
shortsSwitch.addEventListener('change', () => save('shorts',shortsSwitch));
playablesSwitch.addEventListener('change', () => save('playables',playablesSwitch));
SadePrefs.observe(settings => {prefs = settings; render();});
chrome.tabs.query({active:true,currentWindow:true}, tabs => {
  if (chrome.runtime.lastError || !Number.isInteger(tabs?.[0]?.id)) {
    page = null; render(); return;
  }
  chrome.tabs.sendMessage(tabs[0].id,{type:'sade-status'},{frameId:0},reply => {
    page = chrome.runtime.lastError ? null : reply || null;
    render();
  });
});
