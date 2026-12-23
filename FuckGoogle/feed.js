// One observer classifies both types of recommendations. YouTube recycles
// the same card and even the same carousel for different kinds of content.
const SadeFeed = (() => {
  'use strict';
  const host = /^(?:www\.|m\.)?youtube\.com$/i;
  if (!host.test(location.hostname)) return null;
  const {watch, mark, norm, words, marker} = Sade;
  const direct = /^\/shorts(?:\/|$)/i;
  const channelShorts = /^\/(?:@[^/]+|(?:channel|c|user)\/[^/]+)\/shorts\/?$/i;
  const games = /^\/playables(?:\/|$)/i;
  const menus = 'ytd-guide-entry-renderer,ytd-mini-guide-entry-renderer,ytm-pivot-bar-item-renderer,yt-tab-shape,tp-yt-paper-tab,[role="tab"],yt-chip-cloud-chip-renderer,ytm-chip-cloud-chip-renderer';
  const reels = 'ytd-reel-shelf-renderer,ytm-reel-shelf-renderer';
  const shelves = reels+',ytd-rich-shelf-renderer,ytm-rich-shelf-renderer,grid-shelf-view-model,ytd-horizontal-card-list-renderer,ytm-horizontal-card-list-renderer,ytd-shelf-renderer,ytm-shelf-renderer';
  const sections = 'ytd-rich-section-renderer,ytm-rich-section-renderer';
  const cards = 'ytd-rich-item-renderer,ytm-rich-item-renderer,ytd-video-renderer,ytd-grid-video-renderer,ytd-compact-video-renderer,ytm-video-with-context-renderer,ytm-compact-video-renderer,yt-lockup-view-model,ytm-video-renderer,ytd-playlist-video-renderer';
  const shortCard = 'ytm-shorts-lockup-view-model,ytm-shorts-lockup-view-model-v2,yt-shorts-lockup-view-model,ytd-reel-item-renderer,ytd-reel-video-renderer';
  const badge = '[overlay-style="SHORTS"],ytm-thumbnail-overlay-time-status-renderer[data-style="SHORTS"]';
  const gameCard = 'mini-game-card-view-model,yt-mini-game-card-view-model,ytd-mini-game-card-view-model,ytm-mini-game-card-view-model';
  const gameFlag = '[is-mini-game-card-shelf]:not([is-mini-game-card-shelf="false"]),[is-mini-game-shelf]:not([is-mini-game-shelf="false"])';
  const shortLink = 'a[href*="/shorts" i]';
  const gameLink = 'a[href*="/playables" i]';
  const regular = 'a[href^="/watch?"],a[href^="/live/"],a[href^="/playlist?"],a[href*="youtube.com/watch?"],a[href^="/gaming"],a[href^="/feed/gaming"]';
  const containers = [menus,cards,shelves,sections].join(',');
  const tagged = '['+marker+'="shorts"],['+marker+'="playables"]';

  function youtubePath(href) {
    if (!href) return '';
    try {
      const url = new URL(href,location.href);
      if (host.test(url.hostname) && /^https?:$/.test(url.protocol)) return url.pathname;
    } catch { /* malformed link */ }
    return '';
  }
  function isShort(href, includeChannel = false) {
    const path = youtubePath(href);
    return direct.test(path) || (includeChannel && channelShorts.test(path));
  }
  function menuRule(el) {
    const named = el.querySelector('a[title],a[aria-label]');
    const labels = [el.getAttribute('aria-label'),el.title,named?.title,named?.getAttribute('aria-label'),words(el,60)].map(norm);
    if (labels.some(s => /^(?:youtube )?shorts$/.test(s))) return 'shorts';
    if (!el.querySelector('a[href]') && labels.some(s => /^(?:youtube )?playables$/.test(s))) return 'playables';
    return null;
  }
  function hasGameTitle(el) {
    const heading = el.querySelector('h2,[role="heading"],#title,.yt-shelf-header-layout__title');
    // Never use the title of a video as the title of a shelf.
    return heading && !heading.closest(cards) && /^(?:youtube )?playables$/.test(words(heading,60));
  }
  function classify(el) {
    if (el.matches(gameCard)) return 'playables';
    if (el.matches(shortCard)) return 'shorts';
    if (el.matches('a')) {
      const href = el.getAttribute('href');
      if (isShort(href,!!el.closest(menus))) return 'shorts';
      if (games.test(youtubePath(href)) && el.closest(containers+',nav,#guide')) return 'playables';
      return null;
    }
    const menu = el.matches(menus);
    const group = el.matches(shelves+','+sections);
    if (!menu && !group && !el.matches(cards+','+gameFlag)) return null;
    if (menu) {
      const label = menuRule(el);
      if (label) return label;
    }

    // A row can contain a regular video, a Short and a game side by side.
    // In a mixed row leave the wrapper in place and classify each card.
    const hasRegular = !!el.querySelector(regular);
    if (group && hasRegular) return null;
    const game = !hasRegular && (el.matches(gameFlag) || el.querySelector(gameCard+','+gameFlag) ||
      Array.from(el.querySelectorAll(gameLink)).some(a=>games.test(youtubePath(a.getAttribute('href')))) ||
      (group && hasGameTitle(el)));
    const short = el.querySelector(shortCard+','+badge) ||
      (!hasRegular && Array.from(el.querySelectorAll(shortLink)).some(a=>isShort(a.getAttribute('href'),menu)));
    if (game && short) return null;
    if (game) return 'playables';
    if (el.matches(sections)) return null;
    if (short || el.matches(reels) || (el.hasAttribute('is-shorts') && el.getAttribute('is-shorts') !== 'false')) return 'shorts';
    return null;
  }
  watch([containers,shortCard,gameCard,gameFlag,shortLink,gameLink,tagged].join(','), el => {
    const next = classify(el);
    const old = el.getAttribute(marker);
    if (next === old) return;
    if (old === 'shorts' || old === 'playables') mark(el,old,false);
    if (next) mark(el,next,true);
  }, ['href','is-shorts','is-mini-game-card-shelf','is-mini-game-shelf','overlay-style','data-style','aria-label','title','role'], {ancestors:true});

  return {direct, isShort};
})();
