(() => {
  'use strict';
  SadeOffer.run(false);

  // The One Google Bar hosts several different callouts at the same path.
  // Never block a widget by "prid" alone. Match the precise child window.
  const key = 'sade-arama:chrome-callout:1';
  const verified = new WeakMap();
  // Some pages give an otherwise empty frame wrapper a fixed size. Only
  // collapse it if it belongs to this one iframe and contains nothing else.
  function shell(el) {
    if (!el || !el.matches('div,aside') || el.matches('#gb,#main,#search,[role="main"]')) return;
    const frame = el.firstElementChild;
    const hide = el.childElementCount === 1 && frame?.matches('iframe') &&
      ['callout','chrome'].includes(frame.getAttribute(Sade.marker)) &&
      !el.textContent.trim() && ['absolute','fixed'].includes(el.style.position);
    Sade.mark(el, 'shell', !!hide);
  }
  window.addEventListener('message', event => {
    if (event.data?.type !== key || typeof event.data?.chromeOffer !== 'boolean') return;
    if (!/^https:\/\/ogs\.google\.(?:com|pl|com\.tr|de|co\.uk)$/.test(event.origin)) return;
    for (const frame of document.querySelectorAll('iframe[src*="/widget/callout"]')) {
      const url = SadeOffer.frameURL(frame.src);
      if (frame.contentWindow !== event.source || !url || url.origin !== event.origin) continue;
      verified.set(frame,frame.src);
      Sade.mark(frame,'callout',event.data.chromeOffer);
      shell(frame.parentElement);
      break;
    }
  });
  Sade.watch('iframe,['+Sade.marker+'="shell"]', frame => {
    if (frame.tagName !== 'IFRAME') { shell(frame); return; }
    if (verified.get(frame) !== frame.src) Sade.mark(frame,'callout',false);
    shell(frame.parentElement);
  }, ['src','title','aria-label'], {ancestors:true});
})();
