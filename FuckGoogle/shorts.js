(() => {
  'use strict';
  if (!/^(?:www\.|m\.)?youtube\.com$/i.test(location.hostname)) return;
  const {watch, mark, norm, words, marker} = Sade;
  const direct = /^\/shorts(?:\/|$)/i;
  const host = /^(?:www\.|m\.)?youtube\.com$/i;
  const menus = 'ytd-guide-entry-renderer,ytd-mini-guide-entry-renderer,ytm-pivot-bar-item-renderer,yt-tab-shape,tp-yt-paper-tab,[role="tab"],yt-chip-cloud-chip-renderer,ytm-chip-cloud-chip-renderer';
  const shelves = 'ytd-reel-shelf-renderer,ytm-reel-shelf-renderer,ytd-rich-shelf-renderer,ytm-rich-shelf-renderer,grid-shelf-view-model';
  const cards = 'ytd-rich-item-renderer,ytd-video-renderer,ytd-grid-video-renderer,ytd-compact-video-renderer,ytm-video-with-context-renderer,ytm-compact-video-renderer,yt-lockup-view-model,ytm-video-renderer,ytd-playlist-video-renderer';
  const dedicated = 'ytd-reel-shelf-renderer,ytm-reel-shelf-renderer,ytm-shorts-lockup-view-model,ytm-shorts-lockup-view-model-v2,yt-shorts-lockup-view-model,ytd-reel-item-renderer,ytd-reel-video-renderer';
  const badge = '[overlay-style="SHORTS"],ytm-thumbnail-overlay-time-status-renderer[data-style="SHORTS"]';
  const link = 'a[href*="/shorts" i]';
  const regular = 'a[href^="/watch?"],a[href^="/live/"],a[href^="/playlist?"],a[href*="youtube.com/watch?"]';
  const navigationLabel = /^(?:youtube )?shorts$/i;
  const tagged = '['+marker+'="shorts"]';
  function isShort(href, includeChannel = false) {
    if (!href) return false;
    try {
      const url = new URL(href,location.href);
      return host.test(url.hostname) && /^https?:$/.test(url.protocol) &&
        (direct.test(url.pathname) || (includeChannel && /^\/(?:@[^/]+|(?:channel|c|user)\/[^/]+)\/shorts\/?$/i.test(url.pathname)));
    } catch {return false;}
  }
  function isMenu(el) {
    const named = el.querySelector('a[title],a[aria-label]');
    return [el.getAttribute('aria-label'),el.title,named?.title,named?.getAttribute('aria-label'),words(el,60)]
      .some(label=>navigationLabel.test(norm(label)));
  }
  function isShortsElement(el) {
    if (el.matches(dedicated)) return true;
    if (el.matches('a')) return isShort(el.getAttribute('href'), !!el.closest(menus));
    const menu = el.matches(menus);
    if (!menu && !el.matches(cards+','+shelves)) return false;
    if (menu && isMenu(el)) return true;
    if (el.hasAttribute('is-shorts') && el.getAttribute('is-shorts') !== 'false') return true;
    const identified = el.querySelector(dedicated+','+badge);
    // Keep mixed shelves, the rest of the sidebar and non-Shorts results.
    if (!menu && el.querySelector(regular) && (!identified || el.matches(shelves))) return false;
    return !!identified || Array.from(el.querySelectorAll(link)).some(a=>isShort(a.getAttribute('href'),menu));
  }
  watch([menus,shelves,cards,dedicated,link,tagged].join(','), el => {
    mark(el, 'shorts', isShortsElement(el));
  }, ['href','is-shorts','overlay-style','data-style','aria-label','title','role'], {ancestors:true});

  // The network rule covers direct page loads. YouTube also navigates
  // inside the same document, which may involve no main-frame request.
  if (window !== window.top) return;
  let blocking = false;
  function checkPage() {
    if (blocking && direct.test(location.pathname)) location.replace(location.origin + '/');
  }
  function stopLink(event) {
    if (!blocking) return;
    const anchor = event.composedPath().find(node => node?.matches?.('a[href]'));
    if (anchor && isShort(anchor.getAttribute('href'))) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }
  function beforeNavigation(event) {
    if (blocking && event.cancelable && isShort(event.destination?.url)) event.preventDefault();
  }
  window.addEventListener('click',stopLink,true);
  window.addEventListener('auxclick',stopLink,true);
  window.navigation?.addEventListener('navigate',beforeNavigation);
  window.navigation?.addEventListener('currententrychange',checkPage);
  window.addEventListener('popstate',checkPage);
  window.addEventListener('pageshow',checkPage);
  document.addEventListener('yt-navigate-finish',checkPage,true);
  document.addEventListener('yt-page-data-updated',checkPage,true);
  Sade.onShortsChange(enabled => { blocking=enabled; checkPage(); });
})();
