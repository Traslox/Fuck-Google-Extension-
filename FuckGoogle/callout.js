(() => {
  'use strict';
  if (parent === window || !SadeOffer.frameURL(location.href)) return;
  const destination = location.ancestorOrigins?.[0];
  if (!destination || !/^https:\/\/(?:www\.)?google\.(?:com|com\.tr|pl|de|co\.uk|fr|it|es|nl|com\.au|ca|co\.in|com\.br|co\.jp|at|ch)$/.test(destination)) return;
  let previous;
  function refresh() {
    if (!document.body) return;
    const label = Sade.words(document.body,2400) + ' ' + Sade.norm(document.body.getAttribute('aria-label'));
    const chromeOffer = SadeOffer.detect(label);
    if (chromeOffer === previous) return;
    previous = chromeOffer;
    // The parent receives a boolean only, never the text or the URL.
    parent.postMessage({type:'sade-arama:chrome-callout:1', chromeOffer},destination);
  }
  new MutationObserver(refresh).observe(document,{
    childList:true,subtree:true,characterData:true,attributeFilter:['aria-label']
  });
  refresh();
})();
