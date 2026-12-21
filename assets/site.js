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
