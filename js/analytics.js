(() => {
  'use strict';
  const measurementId = 'G-0FLFHRSCL6';
  const preferenceKey = 'dhryciuk-analytics-choice';
  const live = location.hostname === 'dhryciuk.eu';
  let started = false;
  const readChoice = () => { try { return localStorage.getItem(preferenceKey); } catch { return null; } };
  const saveChoice = value => { try { localStorage.setItem(preferenceKey, value); } catch {} };

  function start() {
    if (!live || started) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
    let referrer = '';
    try { if (document.referrer) referrer = new URL(document.referrer).origin; } catch {}
    gtag('config', measurementId, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, page_location: location.origin + location.pathname, page_referrer: referrer });
    gtag('event', 'page_view', { page_location: location.origin + location.pathname, page_referrer: referrer, page_title: document.title });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.appendChild(script);
  }

  function init() {
    if (!live) return;
    const footer = document.querySelector('.journal-footer .footer-inner');
    if (!footer) return;
    const settings = document.createElement('button');
    settings.type = 'button';
    settings.className = 'analytics-settings';
    settings.textContent = 'Ustawienia prywatności';
    footer.appendChild(settings);
    const banner = document.createElement('section');
    banner.className = 'analytics-banner';
    banner.setAttribute('aria-label', 'Zgoda na statystyki');
    banner.innerHTML = '<div><strong>Statystyki odwiedzin</strong><p>Za Twoją zgodą Google Analytics pomoże mi zrozumieć, które strony są czytane. <a href="/prywatnosc.html">Prywatność</a></p></div><div class="analytics-actions"><button type="button" data-choice="denied">Odrzuć</button><button type="button" data-choice="granted">Zgadzam się</button></div>';
    banner.hidden = true;
    document.body.appendChild(banner);
    const show = () => { banner.hidden = false; };
    const choose = choice => {
      saveChoice(choice);
      banner.hidden = true;
      if (choice === 'granted') start();
      else if (started) {
        window['ga-disable-' + measurementId] = true;
        for (const cookie of document.cookie.split(';')) {
          const name = cookie.split('=')[0].trim();
          if (/^_ga(?:_|$)/.test(name)) {
            for (const domain of ['', '; domain=dhryciuk.eu', '; domain=.dhryciuk.eu']) document.cookie = name + '=; Max-Age=0; path=/' + domain;
          }
        }
        location.reload();
      }
    };
    banner.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', () => choose(button.dataset.choice)));
    settings.addEventListener('click', show);
    const choice = readChoice();
    if (choice === 'granted') start();
    else if (choice !== 'denied') show();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
