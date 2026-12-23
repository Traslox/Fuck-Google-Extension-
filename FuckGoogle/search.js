(() => {
  'use strict';
  Sade.pane('search');
  if (!/^\/(?:webhp|search|imghp|images|aimode|m|preferences\/search)?\/?$/.test(location.pathname)) return;
  const {norm, words, mark, watch, marker} = Sade;
  const nav = 'nav,[role="navigation"],[role="tablist"],#hdtb,#top_nav,[data-scope="tabs"]';
  const actions = 'button,[role="button"],[role="tab"],[role="link"],[role="menuitem"],[role="menuitemradio"],[role="checkbox"],[role="switch"],a[href],input[type="button"],input[type="submit"],[jsaction][tabindex]';
  const results = '#search,#rso,#center_col,#rhs,[data-sokoban-container],[data-attrid*="ai_overview" i],[data-attrid*="ai overview" i],[data-ai-overview],.M8OgIe,.g-blk,article';
  const modeName = /^(?:(?:try|open|use|switch to|search in|ask in|go to|continue in|explore in|ask anything in|ask more in) )?(?:ai[ -]?mode|mode ia|modo (?:de |con )?ia|modo ai|ki[ -]?modus|ai[ -]?modus|tryb (?:ai|sztucznej inteligencji)|yapay zeka modu|yz modu|ai modu|modalita (?:ai|ia)|modo de inteligencia artificial|aiモード|ai 모드|режим ии|ии-режим)(?:[.!?]| (?:button|tab|beta|new))?$/i;
  const localAction = /^(?:yapay zeka modu'?n(?:a gec|u dene|u ac|da (?:sor|ara|devam et))|(?:wyprobuj|otworz) tryb ai|przejdz do trybu ai|(?:sor|ara) \(yapay zeka modu\)|(?:dive deeper|dig deeper|go deeper|explore more|ask a follow-up|ask follow-up questions) in ai mode)$/;
  function isMode(label) {
    return modeName.test(label) || localAction.test(label);
  }

  function isModeLink(el) {
    const raw = el.getAttribute('href');
    if (!raw || !/(?:udm=50|\/aimode)/i.test(raw)) return false;
    try {
      const url = new URL(raw, location.href);
      if (url.origin !== location.origin) return false;
      return /^\/aimode\/?$/.test(url.pathname) ||
        (/^\/(?:search|webhp)?\/?$/.test(url.pathname) && url.searchParams.get('udm') === '50');
    } catch { return false; }
  }

  function isModeControl(el) {
    if (!el.matches(actions) || el.querySelector('h1,h2,h3,form,textarea,video,[role="main"],[role="heading"]')) return false;
    // Inside an answer, only a dedicated hand-off to AI Mode can match.
    // Leave citations, disclosure controls, and the answer itself intact.
    if (el.closest(results)) {
      if (!el.matches('button,[role="button"]') && !isModeLink(el)) return false;
      const callToAction = norm(el.getAttribute('aria-label')) || words(el,110);
      return isMode(callToAction) && (isModeLink(el) || localAction.test(callToAction) ||
        /^(?:ask|try|continue|explore|open|go to|switch to) .+/.test(callToAction));
    }
    const inNav = !!el.closest(nav);
    const inBox = !!el.closest('form[role="search"],form[action*="/search"],#searchform,.RNNXgb,[role="search"],[role="menu"],[role="listbox"]');
    if (el.matches('a,[role="link"]') && !inNav && !inBox && !isModeLink(el) && el.tagName !== 'BUTTON') return false;
    if (inNav && isModeLink(el)) return true;

    // Google reuses the same physical button as the normal submit control
    // after typing. Its current accessible name takes priority over old text.
    const aria = norm(el.getAttribute('aria-label'));
    if (aria) return isMode(aria);
    if (el.matches('button.plR5qb.PHjFye')) return false;
    for (const attr of ['data-tooltip','title']) {
      const label = norm(el.getAttribute(attr));
      if (isMode(label)) return true;
    }
    const label = el.tagName === 'INPUT' ? norm(el.value) : words(el, 170);
    if (isMode(label)) return true;
    if (inBox && el.matches('button.plR5qb,[jsname="B6rgad"],button[jsname="Og0Znf"]')) {
      const caption = el.querySelector('.lTxWLe,.u4Uk3c');
      return isMode(words(caption, 100)) && !el.classList.contains('PHjFye');
    }
    return false;
  }

  // Hide only the single-purpose tab's wrapper. Never take an adjacent tab.
  function review(el) {
    if (el.matches('li,[role="listitem"]') || el.getAttribute(marker) === 'tab') {
      const inMenu = !!el.closest(nav);
      const candidates = inMenu ? el.querySelectorAll('a[href],button,[role="tab"],[role="link"]') : [];
      const single = candidates.length === 1 && isModeControl(candidates[0]);
      const name = single ? words(el,140) : '';
      mark(el, 'tab', single && (!name || isMode(name)) && !el.querySelector('form,input,textarea,h3,[role="main"],video'));
    }
    if (el.matches(actions) || el.getAttribute(marker) === 'mode') mark(el,'mode',isModeControl(el));
  }
  watch(actions+',li,[role="listitem"],['+marker+'="mode"],['+marker+'="tab"]', review,
    ['aria-label','role','title','data-tooltip','href','aria-pressed','value','class','jsname','tabindex'],
    {ancestors:true});

  // Left rail in its collapsed and expanded variants. Scope every spatial
  // adjustment to an actual rail. Leave the main result and all forms alone.
  const railSelector = '.O1wTmf,[jsname="LNItVb"],.aim-lhs-panel-container,[jsname="lz2xLb"],[data-lhsb],nav[aria-label],[role="navigation"][aria-label],aside[aria-label],section[aria-label],[jsaction*="aimSyncExpanded"],['+marker+'="rail"]';
  const rails = new Set();
  const railName = /^(?:ai mode (?:history|sidebar)|(?:history|sidebar) (?:of |for )?ai mode|yapay zeka modu (?:gecmisi|yan (?:paneli|cubugu))|historia (?:trybu ai|w trybie ai)|panel boczny trybu ai|ki-modus-verlauf)$/;
  function rail(el) {
    if (el.closest(results) || el.matches('body,html,form,main,[role="main"]') ||
        el.querySelector('main,form,[role="main"],[role="search"],#rso,#search,#searchform,[data-ai-overview],video')) return false;
    if (el.matches('.aim-lhs-panel-container,.O1wTmf.X1pLC,[data-below-delight] .O1wTmf')) return true;
    if (railName.test(norm(el.getAttribute('aria-label')))) return true;
    if (el.matches('[data-lhsb]')) return !!el.closest('.O1wTmf,[jsname="LNItVb"],[jsname="lz2xLb"],[data-below-delight],.aim-lhs-panel-container') ||
      !!el.querySelector('[data-lhsb],button[aria-label="New thread"],button[aria-label="Open sidebar"]');
    return !!el.querySelector('.aim-lhs-panel-container,[data-lhsb],[jsname="lz2xLb"]');
  }
  function updateLayout() {
    for (const el of rails) if (!el.isConnected) rails.delete(el);
    document.documentElement?.toggleAttribute('data-sadearama-rail',!!rails.size);
  }
  watch(railSelector, el => {
    const hidden = rail(el);
    mark(el, 'rail', hidden);
    if (hidden) rails.add(el);
    else rails.delete(el);
  }, ['aria-label','role','jsname','data-lhsb','class','jsaction'],{ancestors:true, after:updateLayout});
})();
