/* Local switches shared by the popup and the relevant content scripts. */
const SadePrefs = (() => {
  'use strict';
  const defaults = Object.freeze({search:true, youtube:true, store:true, shorts:true, playables:true});
  function observe(listener) {
    const current = {...defaults};
    let ready = false;
    const updated = new Set();
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      let changed = false;
      for (const key of Object.keys(defaults)) {
        if (!changes[key]) continue;
        if (!ready) updated.add(key);
        current[key] = changes[key].newValue !== false;
        changed = true;
      }
      if (ready && changed) listener({...current});
    });
    chrome.storage.local.get(defaults, saved => {
      if (chrome.runtime.lastError) {
        // Never block navigation when a user's settings cannot be read.
        for (const key of Object.keys(defaults)) if (!updated.has(key)) current[key] = false;
      } else {
        for (const key of Object.keys(defaults)) if (!updated.has(key)) current[key] = saved[key] !== false;
      }
      ready = true;
      listener({...current});
    });
  }
  return {defaults, observe};
})();
