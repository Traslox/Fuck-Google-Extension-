/* Shared only by the extension's isolated content scripts. No network or storage. */
const Sade = (() => {
  'use strict';
  const marker = 'data-sadearama-hide';
  const pause = 'data-sadearama-paused';
  const norm = text => (text || '').normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f\u200b-\u200f\ufeff]/g, '').replace(/ı/g, 'i')
    .replace(/ł/g, 'l').replace(/[’‘`]/g, "'").replace(/\s+/g, ' ').trim();

  // textContent alone can include an entire stylesheet in a Google button.
  // innerText alone changes after we hide the control. Read label nodes instead.
  function words(el, max = 240) {
    if (!el) return '';
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let joined = '', n;
    while ((n = walk.nextNode())) {
      if (n.parentElement.closest('style,script,noscript,template,svg')) continue;
      joined += n.nodeValue + ' ';
      if (joined.length > max) return '';
    }
    return norm(joined);
  }

  function mark(el, rule, enabled) {
    if (!el || el === document.documentElement) return;
    if (enabled) {
      if (!el.hasAttribute(marker)) el.setAttribute(marker, rule);
    } else if (el.getAttribute(marker) === rule) el.removeAttribute(marker);
  }

  // Inspect the changed control and the newly inserted subtree, never poll.
  // The marker is deliberately excluded from the observed attributes.
  function watch(selector, inspect, attributes = [], options = {}) {
    const found = new Set();
    function collect(root) {
      if (root.nodeType === 1 && root.matches(selector)) found.add(root);
      if (root.querySelectorAll && root.firstElementChild) {
        for (const item of root.querySelectorAll(selector)) found.add(item);
      }
    }
    function flush() {
      for (const item of found) if (item.isConnected) inspect(item);
      found.clear();
    }
    const observer = new MutationObserver(records => {
      const added = new Set(), changed = new Set();
      for (const record of records) {
        const node = record.target;
        if (record.type === 'attributes' && options.acceptAttribute &&
            !options.acceptAttribute(node,record.attributeName)) continue;
        const el = node.nodeType === 1 ? node : node.parentElement;
        if (el) changed.add(el);
        if (record.type === 'childList') {
          for (const item of record.addedNodes) if (item.nodeType === 1) added.add(item);
        }
      }
      // Parsers and client-side navigations often add an entire tree in a
      // single batch. Scan it once and skip redundant descendant records.
      for (const el of added) {
        if (el.isConnected && !added.has(el.parentElement)) collect(el);
      }
      for (const el of changed) {
        if (!el.isConnected || added.has(el)) continue;
        let candidate = el.closest(selector);
        while (candidate) {
          found.add(candidate);
          if (!options.ancestors) break;
          candidate = candidate.parentElement?.closest(selector);
        }
      }
      flush();
      if (options.after) options.after(records);
    });
    const settings = {childList:true, subtree:true, characterData:true};
    if (attributes.length) settings.attributeFilter = attributes;
    observer.observe(document, settings);
    collect(document);
    flush();
    if (options.after) options.after([]);
  }

  let shortsActive = false;
  const shortsListeners = new Set();
  function onShortsChange(callback) {
    shortsListeners.add(callback);
    callback(shortsActive);
  }
  function pane(site, details) {
    let active = true;
    let playablesActive = false;
    function syncRoot() {
      const root = document.documentElement;
      if (!root) return;
      root.toggleAttribute(pause,!active);
      root.toggleAttribute('data-sadearama-shorts',shortsActive);
      root.toggleAttribute('data-sadearama-playables',playablesActive);
    }
    if (!document.documentElement) {
      const start = new MutationObserver(() => {
        if (document.documentElement) {start.disconnect(); syncRoot();}
      });
      start.observe(document,{childList:true});
    }
    SadePrefs.observe(settings => {
      active = settings[site];
      const previous = shortsActive;
      shortsActive = site === 'youtube' && active && settings.shorts;
      playablesActive = site === 'youtube' && active && settings.playables;
      syncRoot();
      if (previous !== shortsActive) for (const fn of shortsListeners) fn(shortsActive);
    });
    if (window !== window.top) return;
    chrome.runtime.onMessage.addListener((message, sender, respond) => {
      if (sender.id !== chrome.runtime.id || message?.type !== 'sade-status') return;
      const rules = Array.from(new Set(Array.from(document.querySelectorAll('['+marker+']'),
        el => el.getAttribute(marker))));
      respond({site, rules, paused:!active, ...details?.()});
    });
  }
  return {norm, words, mark, watch, pane, marker, onShortsChange};
})();
