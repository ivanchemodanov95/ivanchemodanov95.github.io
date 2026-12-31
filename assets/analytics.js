(() => {
  'use strict';
  const ID = 115854525;
  const key = 'portfolioAnalyticsConsentV1';
  const notice = document.getElementById('analytics-notice');
  if (!notice) return;
  const read = () => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = value => { try { localStorage.setItem(key, value); return true; } catch { return false; } };
  // Collection is off until consent AND the provider confirms initialization.
  let enabled = false;
  let pendingScript = null;
  let retryTimer = null;
  let attempts = 0;
  let initIssued = false;
  let readinessTimer = null;
  let networkTimer = null;
  const maxAttempts = 2;
  const status = document.getElementById('analytics-status');
  const setState = state => {
    if (status) {
      status.dataset.state = state;
      status.textContent = status.getAttribute('data-' + state) || '';
    }
  };
  const aggregateKey = 'portfolioAggregateAnalyticsOptOutV1';
  const aggregateStatus = document.getElementById('aggregate-analytics-status');
  const aggregateButton = document.getElementById('aggregate-analytics-optout');
  let aggregateScript = null;
  let aggregateLoaded = false;
  let aggregateOff = true;
  // No cookies, local identifiers, fingerprints or query-string logs in Cloudflare Web Analytics.
  // Respect historical declines and browser privacy signals before loading the public beacon.
  const browserOptOut = () => {
    const nav = window.navigator || {};
    return nav.globalPrivacyControl === true || ['1', 'yes'].includes(nav.doNotTrack) ||
      ['1', 'yes'].includes(window.doNotTrack) || ['1', 'yes'].includes(nav.msDoNotTrack);
  };
  const aggregateState = state => {
    aggregateStatus.dataset.state = state;
    aggregateStatus.textContent = aggregateStatus.getAttribute('data-' + state) || '';
  };
  function startAggregate() {
    try {
      if (browserOptOut() || read() === 'no' || localStorage.getItem(aggregateKey) === 'yes') {
        aggregateState('off'); return;
      }
    } catch { aggregateState('off'); return; }
    aggregateOff = false;
    aggregateButton.hidden = false;
    aggregateState('loading');
    const script = document.createElement('script');
    aggregateScript = script;
    script.type = 'module';
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.setAttribute('data-cf-beacon', JSON.stringify({token:'e92ffdec865c47a7a4c8960e5ba14509'}));
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.onload = () => { if (!aggregateOff) { aggregateLoaded = true; aggregateState('ready'); } };
    script.onerror = () => { if (!aggregateOff) aggregateState('unavailable'); };
    document.head.appendChild(script);
  }
  function stopAggregate() {
    aggregateOff = true;
    aggregateState('off');
    aggregateButton.hidden = true;
    let stored = false;
    try { localStorage.setItem(aggregateKey, 'yes'); stored = true; } catch {}
    if (aggregateScript && !aggregateLoaded) {
      aggregateScript.onload = null;
      aggregateScript.onerror = null;
      aggregateScript.remove();
    }
    return aggregateLoaded && stored;
  }
  aggregateButton.addEventListener('click', () => { if (stopAggregate()) location.reload(); });
  startAggregate();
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
  // Carry only sanitized campaign labels between same-site language routes.
  const carryCampaign = () => {
    const campaign = new URL(trackingURL()).searchParams;
    for (const link of document.querySelectorAll('a.lang[href]')) {
      const target = new URL(link.getAttribute('href'), location.origin);
      if (target.origin !== location.origin || !['/', '/en/'].includes(target.pathname)) continue;
      target.search = campaign.toString();
      link.setAttribute('href', target.pathname + target.search + target.hash);
    }
  };
  carryCampaign();
  const referrer = () => {
    try { return document.referrer ? new URL(document.referrer).origin : ''; }
    catch { return ''; }
  };
  function init() {
    if (enabled || !allowed || pendingScript || retryTimer || initIssued || attempts >= maxAttempts) return;
    attempts += 1;
    setState('loading');
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    const script = document.createElement('script');
    pendingScript = script;
    script.async = true;
    script.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + ID;
    script.onerror = () => {
      if (pendingScript !== script) return;
      pendingScript = null;
      window.clearTimeout(networkTimer); networkTimer = null;
      script.remove();
      setState('unavailable');
      // Retry only a confirmed script error; never race another pending load.
      if (allowed && attempts < maxAttempts) {
        retryTimer = window.setTimeout(() => { retryTimer = null; init(); }, 1500);
      }
    };
    script.onload = () => {
      if (pendingScript !== script) return;
      pendingScript = null;
      window.clearTimeout(networkTimer); networkTimer = null;
      if (!allowed || initIssued) return;
      initIssued = true; // A loaded tag is initialized at most once per page.
      setState('loading');
      readinessTimer = window.setTimeout(() => {
        if (allowed && !enabled) setState('unconfirmed');
      }, 8000);
      try {
        window.ym(ID, 'init', {
          ssr: true, webvisor: false, clickmap: false, trackLinks: false,
          accurateTrackBounce: true, sendTitle: false, triggerEvent: true,
          disableYtm: true, ecommerce: false, trackHash: false,
          url: trackingURL(), referrer: referrer()
        });
      } catch {
        window.clearTimeout(readinessTimer);
        readinessTimer = null;
        setState('unavailable');
      }
    };
    networkTimer = window.setTimeout(() => {
      if (allowed && pendingScript === script) setState('unconfirmed');
    }, 8000);
    document.head.appendChild(script);
  }
  // Official Metrica readiness signal; no assumption of delivery or visit acceptance.
  document.addEventListener('yacounter' + ID + 'inited', () => {
    if (!allowed || !initIssued || enabled) return;
    window.clearTimeout(readinessTimer);
    readinessTimer = null;
    enabled = true;
    setState('ready');
    recordVisibleCases();
    recordVisibleOffers();
  });
  function showNotice(show) {
    notice.hidden = !show;
    document.body.classList.toggle('analytics-choice-open', show);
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
  if (allowed) init();
  else { setState('off'); if (read() !== 'no') showNotice(true); }
  document.getElementById('analytics-accept').addEventListener('click', () => {
    if (!allowed && !initIssued) attempts = 0;
    save('yes'); allowed = true; showNotice(false); init();
  });
  document.getElementById('analytics-decline').addEventListener('click', () => {
    const wasInitialized = initIssued;
    const reloadAggregate = stopAggregate();
    allowed = false; enabled = false;
    const stored = save('no'); showNotice(false); setState('off');
    window.clearTimeout(retryTimer); retryTimer = null;
    window.clearTimeout(readinessTimer); readinessTimer = null;
    window.clearTimeout(networkTimer); networkTimer = null;
    if (pendingScript) { pendingScript.onload = null; pendingScript.onerror = null; pendingScript.remove(); pendingScript = null; }
    if (wasInitialized) {
      // Stop collection immediately and reload without analytics. Remove only this site's Metrica keys.
      try { for (const k of Object.keys(localStorage)) if (k.startsWith('_ym')) localStorage.removeItem(k); } catch {}
      for (const item of document.cookie.split(';')) {
        const name = item.split('=')[0].trim();
        if (name.startsWith('_ym')) document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax';
      }
      if (stored || reloadAggregate) location.reload();
      else { try { window.ym(ID, 'destruct'); } catch {} }
    } else if (reloadAggregate) location.reload();
  });
  document.getElementById('analytics-settings').addEventListener('click', () => {
    showNotice(true);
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
          if (!casesCounted && goal('cases_view')) casesCounted = true;
          if (casesCounted) observer.disconnect();
        }
      }, {threshold: 0.05});
      observer.observe(cases);
    }
  } else {
    window.addEventListener('scroll', recordVisibleOffers, {passive: true});
    window.addEventListener('resize', recordVisibleOffers);
  }
})();
