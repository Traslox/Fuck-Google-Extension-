(() => {
  'use strict';
  if (!SadeFeed) return;
  const {direct, isShort} = SadeFeed;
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
