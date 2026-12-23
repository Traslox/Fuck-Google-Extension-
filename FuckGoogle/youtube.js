(() => {
  'use strict';
  Sade.pane('youtube');
  const {mark, norm, words, watch, marker} = Sade;
  // The same element may subsequently show "Saved to playlist".
  // Hide only the interruption message, never a toast container or the player.
  const boxes = 'yt-notification-action-renderer,ytm-notification-action-renderer,ytd-notification-action-renderer,tp-yt-paper-toast,paper-toast,yt-toast,ytm-toast,ytm-notification-text-renderer,.yt-notification-action-renderer.toast-button,.ytp-toast,#toast,[role="alert"],[role="status"],[role="alertdialog"]';
  const keep = 'video,form,ytd-watch-flexy,ytd-player,#movie_player,.html5-video-player,.ytp-error,.ytp-error-content-wrap,ytd-popup-container,ytd-comment-thread-renderer,ytd-comments';
  const phrases = [
    /^(?:(?:are you |still )?experiencing (?:any )?(?:(?:video |playback )?(?:interruptions?|issues?|problems?))|having (?:any )?(?:playback )?(?:issues?|problems?))(?:\s*\?|$|\s+(?:find out|learn more))/,
    /^(?:(?:video(?:da|yu izlerken)? |oynatma sirasinda |oynatmada )?(?:kesinti(?:ler)?|duraklama(?:lar)?|aksama(?:lar)?|(?:herhangi bir )?sorun(?:lar)?)(?: mi yasiyorsunuz| yasiyor musunuz)|(?:sorun|kesinti)(?:larla|yle)? karsilasiyor musunuz|video(?:da)? kesinti(?:ler)? mi (?:oluyor|var)|oynatma sorunlari mi yasiyorsunuz|kesinti(?:ler)? mi oluyor|yayin kesiliyor mu)(?:\s*\?|$)/,
    /^(?:(?:czy )?(?:wystepuja|zauwazasz|masz|napotykasz|zdarzaja sie|doswiadczasz) (?:u ciebie )?(?:przerwy?|zaklocen(?:ia)?|problem(?:y|ow))(?: (?:w (?:odtwarzaniu|ogladaniu)|z odtwarzaniem)(?: filmu| filmow| wideo)?)?|(?:czy )?(?:film|odtwarzanie) (?:sie zacina|jest przerywan[ey])|przerwy w odtwarzaniu)(?:\s*\?|$)/,
    /^(?:kommt es zu unterbrechungen|unterbrechungen bei der wiedergabe|gibt es unterbrechungen|vous (?:constatez|rencontrez|subissez) des interruptions|des interruptions|(?:¿\s*)?(?:sufres|experimentas|tienes|hay) interrupciones|interrupcoes na reproducao|enfrentando interrupcoes|interruzioni durante la riproduzione)(?:\s*\?|$)/
  ];

  function interruption(el) {
    if (!el.matches(boxes) || el.matches(keep) || el.closest('ytd-comments,ytd-comment-thread-renderer,.ytp-error') ||
        el.querySelector('video,form,#movie_player,.html5-video-player,.ytp-error,ytd-watch-flexy,ytd-comments')) return false;
    const message = el.querySelector('yt-formatted-string#text,#text-container #text,.ytp-toast-text,#message,#text');
    const names = [words(message), words(el,400), norm(el.getAttribute('aria-label'))];
    if (names.some(text => text && phrases.some(re => re.test(text)))) return true;
    // Some localized variants only have a help action. Limit this fallback
    // to the notification renderer and the specific YouTube help anchor.
    if (!el.matches('yt-notification-action-renderer,ytm-notification-action-renderer,tp-yt-paper-toast,#toast')) return false;
    const link = el.querySelector('a[href*="check_ad_blockers"]');
    if (!link || link.closest('[hidden],[aria-hidden="true"]') || link.style.display === 'none') return false;
    try {
      const url = new URL(link.href);
      return url.hostname === 'support.google.com' && url.pathname.startsWith('/youtube/') &&
        url.hash === '#check_ad_blockers';
    } catch { return false; }
  }

  watch(boxes+',['+marker+'="interrupt"]', el => mark(el,'interrupt',interruption(el)),
    ['aria-label','role','href','opened','hidden','aria-hidden'], {ancestors:true});
})();
