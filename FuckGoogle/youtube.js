(() => {
  'use strict';
  // Keep only a per-document flag. The message often disappears before
  // the user opens the popup. No text, video ID or timestamp is retained.
  let interruptionSeen = false;
  Sade.pane('youtube', () => ({interruptionSeen}));
  const {mark, norm, words, watch, marker} = Sade;
  // A modern snackbar may have no ARIA role, no button and no help link.
  const row = 'snackbar-view-model,yt-snackbar-view-model,ytm-snackbar-view-model,.snackbarViewModelHost,.ytSnackbarViewModelHost,yt-snackbar,ytm-snackbar,.ytp-snackbar';
  const stack = 'snackbar-container,yt-snackbar-container,ytm-snackbar-container,.ytSnackbarContainerHost,.ytSnackbarContainerOpened';
  const title = '.snackbarViewModelTitle,.ytSnackbarViewModelTitle,.snackbarViewModelMessage';
  const wrapper = '.snackbarViewModelEngagementBarWrapper';
  const toast = 'yt-notification-action-renderer,ytm-notification-action-renderer,ytd-notification-action-renderer,tp-yt-paper-toast,paper-toast,yt-toast,ytm-toast,ytm-notification-text-renderer,.yt-notification-action-renderer.toast-button,.ytp-toast,#toast';
  const alerts = '[role="alert"],[role="status"],[role="alertdialog"]';
  const surfaces = [row,stack,wrapper,toast].join(',');
  const boxes = [surfaces,alerts,title].join(',');
  const message = title+',yt-formatted-string#text,#text-container #text,.ytp-toast-text,#message,#text';
  const keep = 'video,form,ytd-watch-flexy,ytd-player,#movie_player,.html5-video-player,.ytp-error,.ytp-error-content-wrap,ytd-popup-container,ytd-comment-thread-renderer,ytd-comments,.ytp-chrome-controls,.ytp-progress-bar';
  const excluded = 'ytd-comments,ytd-comment-thread-renderer,yt-live-chat-renderer,.ytp-error,.ytp-error-content-wrap';
  const phrases = [
    /^(?:(?:are you |still )?experiencing\s*(?:any )?(?:(?:video |playback )?(?:interruptions?|issues?|problems?))|having (?:any )?(?:playback )?(?:issues?|problems?))(?:\s*\?|$|\s+(?:find out|learn more))/,
    /^(?:(?:video(?:da|yu izlerken)? |oynatma sirasinda |oynatmada )?(?:kesinti(?:ler)?|duraklama(?:lar)?|aksama(?:lar)?|(?:herhangi bir )?sorun(?:lar)?)(?: mi yasiyorsunuz| yasiyor musunuz)|(?:sorun|kesinti)(?:larla|lerle|yle)? (?:karsilasiyor musunuz|mi karsilasiyorsunuz)|video(?:da)? kesinti(?:ler)? mi (?:oluyor|var)|oynatma sorunlari mi yasiyorsunuz|kesinti(?:ler)? mi oluyor|yayin kesiliyor mu)(?:\s*\?|$)/,
    /^(?:(?:czy )?(?:wystepuja|zauwazasz|masz|napotykasz|zdarzaja sie|doswiadczasz) (?:u ciebie )?(?:przerwy?|zaklocen(?:ia)?|problem(?:y|ow))(?: (?:w (?:odtwarzaniu|ogladaniu)|z odtwarzaniem)(?: filmu| filmow| wideo)?)?|(?:czy )?(?:film|odtwarzanie) (?:sie zacina|jest przerywan[ey]|nie odtwarza sie plynnie)|przerwy w odtwarzaniu)(?:\s*\?|$)/,
    /^(?:kommt es zu unterbrechungen|unterbrechungen bei der wiedergabe|gibt es unterbrechungen|vous (?:constatez|rencontrez|subissez) des interruptions|des interruptions|(?:¿\s*)?(?:sufres|experimentas|tienes|hay) interrupciones|interrupcoes na reproducao|enfrentando interrupcoes|interruzioni durante la riproduzione)(?:\s*\?|$)/
  ];

  function matchesMessage(text) {
    return !!text && phrases.some(re => re.test(text));
  }

  function matchesLabel(el) {
    if (!el) return false;
    if (matchesMessage(norm(el.getAttribute('aria-label'))) ||
        matchesMessage(norm(el.getAttribute('title'))) ||
        matchesMessage(words(el,400))) return true;
    // Some views split a word across spans. Join adjacent fragments without
    // inserting spaces as a second pass for short, plain labels.
    const raw = el.textContent;
    return raw.length <= 400 && matchesMessage(norm(raw));
  }

  function helpAction(el) {
    for (const link of el.querySelectorAll('a[href*="check_ad_blockers"]')) {
      if (link.closest('[hidden],[aria-hidden="true"]') || link.style.display === 'none') continue;
      try {
        const url = new URL(link.href);
        if (url.hostname === 'support.google.com' && url.pathname.startsWith('/youtube/') &&
            url.hash === '#check_ad_blockers') return true;
      } catch { /* an incomplete link is not evidence */ }
    }
    return false;
  }

  function interruption(el) {
    if (!el.matches(boxes) || el.matches(keep) || el.closest(excluded) ||
        el.querySelector('video,form,#movie_player,.html5-video-player,.ytp-error,ytd-watch-flexy,ytd-comments')) return false;
    // When multiple messages are queued, hide only the matching row.
    // A standalone host can also contain the message without a row.
    if (el.matches(stack+','+alerts)) {
      const rows = el.querySelectorAll(row);
      if (rows.length > 1 || (rows.length && el.childElementCount > 1) ||
          el.querySelectorAll(title).length > 1) return false;
    }
    if (matchesLabel(el.querySelector(message)) || matchesLabel(el)) return true;
    if (el.matches(surfaces) && matchesLabel(el.querySelector(title))) return true;
    return el.matches(surfaces) && helpAction(el);
  }

  function inspect(el) {
    const matched = interruption(el);
    mark(el,'interrupt',matched);
    if (matched && !document.documentElement.hasAttribute('data-sadearama-paused')) interruptionSeen = true;
  }
  const tagged = '['+marker+'="interrupt"]';
  watch(boxes+','+tagged, inspect,
    ['aria-label','role','href','opened','hidden','aria-hidden','title','class'], {
      ancestors:true,
      acceptAttribute(el,attribute) {
        // Ignore class changes on the progress bar and on unrelated feed items.
        return attribute !== 'class' || el.getAttribute(marker) === 'interrupt' ||
          /snackbar|toast/i.test(el.getAttribute('class') || '');
      }
    });

  // Recheck pre-existing surfaces reused across a seek or in-page navigation.
  // Normal insertions and text edits are caught before paint by the observer.
  let pending = false;
  function refresh() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      for (const el of document.querySelectorAll(surfaces+','+tagged)) inspect(el);
    });
  }
  for (const event of ['playing','seeking','seeked','yt-navigate-finish']) {
    document.addEventListener(event,refresh,{capture:true,passive:true});
  }
})();
