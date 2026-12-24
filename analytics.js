(() => {
  const site = document.currentScript.dataset.site
  if (!site || location.hostname !== 'jasonbinong.github.io' ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return

  // Only send fixed labels. Never include URL parameters, link text or form values.
  function count(label) {
    const url = new URL('https://' + site + '.goatcounter.com/count')
    url.searchParams.set('p', '/' + label)
    fetch(url, {mode:'no-cors', credentials:'omit', referrerPolicy:'no-referrer',
      cache:'no-store', keepalive:true}).catch(() => {})
  }
  const projects = new Map([
    ['/15-Weeks-At-UMBC/', 'semester'],
    ['/transferiq/', 'transferiq'],
    ['/beyond-apply/', 'beyond-apply']
  ])
  count('portfolio')
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]')
    if (!link) return
    const url = new URL(link.href)
    if (url.origin !== location.origin) return
    const slug = projects.get(url.pathname)
    if (slug) count('launch/' + slug)
    else if (url.pathname === '/assets/Jason-Binong-Resume.pdf') count('click/resume')
    else if (link.id === 'study') count('study/' + projects.get(new URL(document.getElementById('start').href).pathname))
  })
  let elapsed = 0, started = Date.now(), timer
  function schedule() {
    clearTimeout(timer)
    if (document.hidden) elapsed += Date.now() - started
    else {
      started = Date.now()
      timer = setTimeout(() => {
        document.removeEventListener('visibilitychange', schedule)
        count('engagement/30-seconds')
      }, Math.max(0, 30000 - elapsed))
    }
  }
  document.addEventListener('visibilitychange', schedule)
  schedule()
})()
