'use strict';
// Only main-frame navigations to a YouTube /shorts path. This excludes video
// resources, embedded players, ordinary watch pages, and other websites.
const directShorts = {
  id: 1, priority: 1,
  action: {type:'redirect',redirect:{regexSubstitution:'\\1'}},
  condition: {
    regexFilter:'^(https://(www\\.|m\\.)?youtube\\.com/)shorts([/?#].*)?$',
    isUrlFilterCaseSensitive: false,
    resourceTypes: ['main_frame']
  }
};
let pending = Promise.resolve();
function syncRedirect() {
  pending = pending.then(async () => {
    const state = await chrome.storage.local.get({youtube:true,shorts:true});
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds:[directShorts.id],
      addRules: state.youtube && state.shorts ? [directShorts] : []
    });
  }).catch(error => console.warn('Could not update the Shorts navigation rule.',error.message));
}
chrome.runtime.onInstalled.addListener(syncRedirect);
chrome.runtime.onStartup.addListener(syncRedirect);
chrome.storage.onChanged.addListener((changes,area) => {
  if (area === 'local' && (changes.youtube || changes.shorts)) syncRedirect();
});
