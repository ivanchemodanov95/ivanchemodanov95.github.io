(() => {
  'use strict';
  const ID = 115854525;
  const key = 'portfolioAnalyticsConsentV1';
  const notice = document.getElementById('analytics-notice');
  if (!notice) return;
  const read = () => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = value => { try { localStorage.setItem(key, value); return true; } catch { return false; } };
  let enabled = false;
  let allowed = read() === 'yes';
  let casesCounted = false;
  let offersCounted = false;
  let filmCounted = false;
  // Allow only neutral campaign labels, not arbitrary query strings or personal data.
  const trackingURL = () => {
    const url = new URL(location.origin + location.pathname);
    const incoming = new URLSearchParams(location.search);
    for (const name of ['utm_source','utm_medium','utm_campaign','utm_content']) {
      const value = incoming.get(name);
      if (value && /^[a-zA-Z0-9_-]{1,48}$/.test(value)) url.searchParams.set(name, value);
    }
    return url.href;
  };
  const referrer = () => {
    try { return document.referrer ? new URL(document.referrer).origin : ''; }
    catch { return ''; }
  };
  function init() {
    if (enabled || !allowed) return;
    enabled = true;
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + ID;
    document.head.appendChild(script);
    window.ym(ID, 'init', {
      ssr: true, webvisor: false, clickmap: false, trackLinks: false,
      accurateTrackBounce: true, sendTitle: false, url: trackingURL(), referrer: referrer()
    });
  }
  const placements = new Set(['hero', 'offers', 'case', 'contact']);
  const offerSelector = '#offers, .ai-cta, #private-consultations, #mentoring, #consulting';
  // Funnel view means a price label is actually visible, not merely an offer CTA.
  const priceSelector = '#private-consultations .private-intro-tag, #private-consultations .private-price strong';
  const placement = el => {
    if (el.closest('.hero')) return 'hero';
    if (el.closest(offerSelector)) return 'offers';
    if (el.closest('#ai, #cases, #web, #agent-lab')) return 'case';
    if (el.closest('#contact')) return 'contact';
    return undefined;
  };
  const goal = (name, where) => {
    if (!enabled || !allowed || typeof window.ym !== 'function') return false;
    if (placements.has(where)) window.ym(ID, 'reachGoal', name, {placement: where});
    else window.ym(ID, 'reachGoal', name);
    return true;
  };
  function recordVisibleOffers() {
    if (offersCounted || !allowed || !enabled) return;
    for (const offer of document.querySelectorAll(priceSelector)) {
      const r = offer.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight && r.width > 0 &&
          goal('offers_view', 'offers')) { offersCounted = true; break; }
    }
  }
  function recordVisibleCases() {
    const cases = document.getElementById('cases');
    if (!cases || casesCounted || !allowed || !enabled) return;
    const r = cases.getBoundingClientRect();
    if (r.bottom > 0 && r.top < window.innerHeight && r.width > 0) {
      goal('cases_view'); casesCounted = true;
    }
  }
  if (allowed) { init(); recordVisibleCases(); recordVisibleOffers(); }
  else if (read() !== 'no') notice.hidden = false;
  document.getElementById('analytics-accept').addEventListener('click', () => {
    save('yes'); allowed = true; init(); notice.hidden = true; recordVisibleCases(); recordVisibleOffers();
  });
  document.getElementById('analytics-decline').addEventListener('click', () => {
    const wasEnabled = enabled; allowed = false; const stored = save('no'); notice.hidden = true;
    if (wasEnabled) {
      // Stop collection immediately and reload without analytics. Remove only this site's Metrica keys.
      try { for (const k of Object.keys(localStorage)) if (k.startsWith('_ym')) localStorage.removeItem(k); } catch {}
      for (const item of document.cookie.split(';')) {
        const name = item.split('=')[0].trim();
        if (name.startsWith('_ym')) document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax';
      }
      if (stored) location.reload();
      else { try { window.ym(ID, 'destruct'); } catch {} }
    }
  });
  document.getElementById('analytics-settings').addEventListener('click', () => {
    notice.hidden = false;
    document.getElementById('analytics-accept').focus();
  });
  document.getElementById('analytics-more').addEventListener('click', () => {
    document.getElementById('analytics-privacy').open = true;
  });
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    const where = placement(link);
    if (/^\/assets\/Ivan_Chemodanov_CV_(RU|EN)\.pdf$/i.test(href)) goal('resume_click', where);
    else if (/^https:\/\/t\.me\/vanya_chem(?:\/?$)/i.test(href)) { goal('contact_click', where); goal('telegram_click', where); }
    else if (/^mailto:/i.test(href)) { goal('contact_click', where); goal('email_click', where); }
    else if (/^https:\/\/www\.linkedin\.com\/in\//i.test(href)) { goal('contact_click', where); goal('linkedin_click', where); }
    else if (/^\/assets\/ivan-chemodanov\.vcf$/i.test(href)) goal('vcard_click', where);
    else if (link.closest('#cases') && href.startsWith('#')) goal('case_navigation', where);
    else if (href === 'https://career.habr.com/vanya_chem') goal('habr_click', where);
    else if (href === 'https://kondratev-video.github.io/nikita-kondratev/') goal('web_demo_click', where);
  }, true);
  // Count genuine playback, not clicks or an attempted play; never send a media URL.
  document.addEventListener('playing', event => {
    const player = event.target;
    if (filmCounted || !player.matches?.('#fashion-player') || player.paused || player.ended) return;
    if (goal('film_play', 'case')) filmCounted = true;
  }, true);
  // Record real case detail opens; no medical/contact information or raw text.
  document.addEventListener('toggle', event => {
    if (event.target.matches?.('article.case details') && event.target.open) goal('case_open', 'case');
  }, true);
  // A visible case section is the upper funnel step even if no details are opened.
  if ('IntersectionObserver' in window) {
    const offers = document.querySelectorAll(priceSelector);
    const offersObserver = new IntersectionObserver(entries => {
      if (!offersCounted && entries.some(entry => entry.isIntersecting) &&
          goal('offers_view', 'offers')) {
        offersCounted = true; offersObserver.disconnect();
      }
    }, {threshold: 0.05});
    for (const offer of offers) offersObserver.observe(offer);
    const cases = document.getElementById('cases');
    if (cases) {
      const observer = new IntersectionObserver(entries => {
        if (enabled && allowed && entries.some(entry => entry.isIntersecting)) {
          if (!casesCounted) { goal('cases_view'); casesCounted = true; } observer.disconnect();
        }
      }, {threshold: 0.05});
      observer.observe(cases);
    }
  } else {
    window.addEventListener('scroll', recordVisibleOffers, {passive: true});
    window.addEventListener('resize', recordVisibleOffers);
  }
})();
