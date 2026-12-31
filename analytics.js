(() => {
  const key = 'binongarcade.analytics.off'
  if (location.hash === '#noanalytics' || location.hash === '#restoreanalytics') {
    const off = location.hash === '#noanalytics'
    let message
    try {
      if (off) localStorage.setItem(key, '1')
      else localStorage.removeItem(key)
      message = off ? 'Portfolio analytics off in this browser.' : 'Portfolio analytics preference reset.'
    } catch {
      message = 'Analytics skipped this time. Browser storage unavailable.'
    }
    const notice = document.createElement('button')
    notice.textContent = message + '  ×'
    notice.style.cssText = 'position:fixed;top:12px;left:12px;max-width:90vw;z-index:99999;background:#211842;color:white;padding:14px;border:1px solid gold;border-radius:10px'
    notice.onclick = () => notice.remove()
    document.body.append(notice)
    return
  }
  function optedOut() {
    try { return localStorage.getItem(key) === '1' } catch { return true }
  }
  const site = document.currentScript.dataset.site
  if (!site || !['jasonbinong.github.io','jasonbinong.dev','www.jasonbinong.dev'].includes(location.hostname) ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return

  // Only send fixed labels. Never include URL parameters, link text or form values.
  const sources = {github: 'github.com', linkedin: 'linkedin.com', handshake: 'joinhandshake.com', agensi: 'agensi.io'}
  function referral() {
    const tag = new URL(location.href).searchParams.get('src')
    if (Object.hasOwn(sources, tag)) return sources[tag]
    if (!document.referrer) return
    try {
      const host = new URL(document.referrer).hostname
      return Object.values(sources).find(domain => host === domain || host.endsWith('.' + domain))
    } catch { return }
  }
  const source = referral()
  function count(label) {
    if (optedOut()) return
    const url = new URL('https://' + site + '.goatcounter.com/count')
    url.searchParams.set('p', '/' + label)
    if (source && label === 'portfolio') url.searchParams.set('r', 'https://' + source + '/')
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
