(() => {
  const menu = document.querySelector('.menu')
  const header = document.querySelector('.topbar')
  const close = () => menu.setAttribute('aria-expanded', 'false')
  menu.onclick = () => menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'))
  document.addEventListener('click', e => { if (!menu.contains(e.target)) close() })
  document.addEventListener('focusin', e => { if (!header.contains(e.target)) close() })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { close(); menu.focus() }
  })
  document.documentElement.classList.add('js')
  function showCase() {
    const card = document.getElementById(location.hash.slice(1))
    if (card?.matches('article.case')) card.querySelector('details').open = true
  }
  window.addEventListener('hashchange', showCase)
  showCase()
  const lang = document.querySelector('.lang')
  const base = lang.href
  const mobile = matchMedia('(max-width:820px)')
  function positionLanguage() {
    close()
    if (mobile.matches) menu.before(lang)
    else header.append(lang)
  }
  positionLanguage()
  mobile.addEventListener('change', positionLanguage)
  function updateLanguageLink() {
    lang.href = base + (location.hash === '#twin' ? '' : location.hash)
  }
  updateLanguageLink()
  window.addEventListener('hashchange', updateLanguageLink)
  let closed = []
  window.addEventListener('beforeprint', () => {
    closed = [...document.querySelectorAll('details:not([open])')]
    closed.forEach(el => { el.open = true })
  })
  window.addEventListener('afterprint', () => closed.forEach(el => { el.open = false }))
})()

;
// Progressive enhancement: the film remains a direct MP4 link without JavaScript.
(() => {
  const link=document.querySelector('.film-link[data-film]');
  if(!link)return;
  link.addEventListener('click', event=>{
    if(event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
    event.preventDefault();
    let video=document.getElementById('fashion-player');
    if(!video){
      video=document.createElement('video');video.id='fashion-player';video.className='film-player';
      video.tabIndex=0;video.controls=true;video.muted=true;video.playsInline=true;video.preload='none';
      video.width=270;video.height=480;video.setAttribute('aria-label',link.getAttribute('aria-label'));
      video.src=link.href;link.after(video);link.setAttribute('aria-controls',video.id);
    }
    video.hidden=false;video.focus({preventScroll:true});const started=video.play();if(started)started.catch(()=>{});
    video.scrollIntoView({block:'nearest',behavior:'instant'});
  });
})();
