/* Only Chrome recommendations. No dismissal clicks, consent changes or cookies. */
const SadeOffer = (() => {
  'use strict';
  const {norm, words, mark, watch, marker} = Sade;
  const recommends = [
    /\bgoogle (?:recommends|suggests) (?:that you (?:use|switch to)|using|trying|switching to) (?:google )?chrome\b/,
    /\b(?:google,? )?(?:google )?chrome(?:'u| tarayicisini|'u kullanmanizi|'a gecmenizi| kullanmanizi| tarayicisini kullanmanizi) (?:oneriyor|onerir(?:iz)?|tavsiye ediyor(?:uz)?)\b/,
    /\bgoogle (?:zaleca|poleca|rekomenduje|sugeruje) (?:korzystanie z |uzywanie |uzycie |przejscie na |przegladarke |przegladarki |przegladarke internetowa )*(?:przegladarki )?(?:google )?chrome/,
    /\bgoogle (?:empfiehlt|recommande|recomienda|recomenda|consiglia) [^.!?]{0,62}\bchrome\b/
  ];
  const switchTo = /(?:\bswitch to (?:google )?chrome\b|\btry (?:google )?chrome\b|\bchrome'a gec(?:in|mek|is yapin)?\b|\b(?:przejdz|przejsc|zmien przegladarke) na (?:google )?chrome\b|\bzu (?:google )?chrome wechseln|\bpasser a (?:google )?chrome\b|\bcambiar a (?:google )?chrome\b)/;
  const storeOnly = /(?:\b(?:use|install|download|get) (?:google )?chrome to (?:add|use|install|download) (?:these |this )?(?:extensions?|themes?)|\b(?:to (?:install|add|use) (?:extensions?|themes?)).{0,55}(?:use|switch to|download|install) (?:google )?chrome\b|\b(?:uzantilari|eklentileri|temalari).{0,64}chrome'u (?:indirin|kullanin)|\b(?:aby|zeby) (?:dodawac|dodac|instalowac|zainstalowac) .{0,60}chrome\b)/;
  const actions = /(?:don'?t switch|no thanks?|not now|maybe later|dismiss|switch to (?:google )?chrome|download (?:google )?chrome|gecis yapma|gecme|hayir,? tesekkurler|simdi degil|nie przechodz|nie,? dziekuje|nie teraz|nein,? danke|non merci|no,? gracias)/;
  const region = 'dialog,[role="dialog"],[role="alertdialog"],[role="alert"],[role="status"],[role="banner"],[popover],#promo,#promo-header,.promo-header,[data-chrome-promo],[data-browser-promo]';
  const noHide = 'html,body,main,header,footer,nav,form,[role="main"],[role="search"],[role="navigation"],#gb,#search,#rso,#center_col,#rhs,#searchform,#app,#content,#main';
  const editorial = '#rso,#search,#center_col,#rhs,article,[data-ai-overview],[data-attrid*="ai_overview" i],[data-sokoban-container],[role="article"],[itemprop="review"],[itemprop="description"],[itemprop="name"]';
  const controls = 'button,[role="button"],a[href]';
  const noTouch = 'form,input:not([type="button"]):not([type="submit"]),textarea,video,[role="main"],main,article,#search,#rso,[data-ai-overview],[role="search"],[role="navigation"],[itemprop="review"]';

  function detect(text, store = false) {
    return text.includes('chrome') && (recommends.some(re => re.test(text)) ||
      switchTo.test(text) || (store && storeOnly.test(text)));
  }
  function frameURL(src) {
    try {
      const u = new URL(src, location.href);
      if (u.protocol !== 'https:' || !/^ogs\.google\.(?:com|pl|com\.tr|de|co\.uk)$/.test(u.hostname) ||
          !/^\/(?:u\/[^/]+\/)?widget\/callout(?:\/|$)/.test(u.pathname)) return null;
      return u;
    } catch {return null;}
  }

  function run(store) {
    const rule = store ? 'store' : 'chrome';
    const signature = '[jscontroller="o2G9me"][jslog^="276336;"]';
    const known = store ? region+','+signature : region;
    const flagged = '['+marker+'="'+rule+'"]';
    const selector = [known,flagged,'[aria-label*="chrome" i]','a[href*="google.com/chrome"]',
      'a[href^="/chrome/"]','iframe[title*="chrome" i]','iframe[aria-label*="chrome" i]',
      '[role="heading"]','h2','h3','[data-ogsr-up] [role="button"]','button'].join(',');
    function qualifies(el) {
      if (el.matches(noHide) || el.closest(editorial) || el.querySelector(noTouch)) return false;
      if (el.matches('iframe')) return detect(norm(el.title || el.getAttribute('aria-label')),store) && !!frameURL(el.src);
      const content = words(el,900);
      const aria = norm(el.getAttribute('aria-label'));
      const label = (aria+' '+content).trim();
      // Do not mistake product descriptions, installation controls or reviews
      // for an offer, even if they quote the complete message.
      if (store && /(?:add to chrome|remove from chrome|chrome'a ekle|chrome'dan kaldir|dodaj do chrome|usun z chrome)/.test(label)) return false;
      if (el.matches('a,button,[role="button"],[role="heading"],h1,h2,h3')) return false;
      if (store && el.matches(signature)) return true;
      if (!detect(label,store)) return false;
      if (el.matches(known)) return true;
      if (el.querySelector('h1') || el.querySelectorAll(controls).length > 5) return false;
      const dismiss = actions.test(content) || el.querySelector('button[aria-label="Close"],button[aria-label="Dismiss"]');
      const chromeLink = el.querySelector('a[href*="google.com/chrome"],a[href^="/chrome/"]');
      return !!(el.querySelector(controls) && (dismiss || chromeLink) &&
        (recommends.some(re => re.test(label)) || (store && storeOnly.test(label)) ||
         (switchTo.test(label) && (/extensions|themes|uzanti|rozszerze|browser|tarayici|przegladark/.test(label) || el.querySelectorAll(controls).length > 1))));
    }
    function inspect(el) {
      if (el.matches(flagged)) mark(el,rule,qualifies(el));
      if (el.closest(editorial)) return;
      if (el.matches(known) || el.tagName === 'IFRAME') {
        mark(el, rule, qualifies(el));
        return;
      }
      const label = norm(el.getAttribute('aria-label'))+' '+words(el,240);
      if (!/chrome/.test(label) && !actions.test(label) && !el.matches('a[href*="google.com/chrome"],a[href^="/chrome/"]')) return;
      const container = el.closest(known);
      if (container && qualifies(container)) { mark(container,rule,true); return; }
      for (let p = el, i = 0; p && i < 7 && !p.matches(noHide); p = p.parentElement, i++) {
        if (qualifies(p)) { mark(p,rule,true); return; }
      }
    }
    watch(selector,inspect,['role','aria-label','title','jscontroller','jslog','src','href'],{ancestors:true});
  }
  return {run, detect, frameURL};
})();
