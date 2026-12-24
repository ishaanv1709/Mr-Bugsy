// Public pages only. No client identifiers or project data.
(() => {
  if (location.hostname !== 'mr-bugsy.vercel.app' ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return

  const page = { '/': 'home', '/docs': 'docs', '/demo': 'demo', '/about': 'about', '/feature-request': 'feature_request' }[location.pathname.replace(/\/$/, '') || '/']
  if (!page) return

  const campaigns = ['producthunt', 'github', 'reddit', 'x', 'verification']
  const url = new URL(location.href)
  const campaign = url.searchParams.get('utm_source')?.toLowerCase()
  let source = campaigns.includes(campaign) ? campaign : 'direct'
  try {
    const ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''
    if (source === 'direct') {
      if (ref && ref !== location.hostname) {
        source = ({ 'producthunt.com': 'producthunt', 'github.com': 'github',
          'reddit.com': 'reddit', 'x.com': 'x', 't.co': 'x' })[ref] || 'other'
      } else {
        source = sessionStorage.getItem('bugsy-source') || 'direct'
      }
    }
    if (![...campaigns,'other','direct'].includes(source)) source = 'direct'
    sessionStorage.setItem('bugsy-source', source)
  } catch { /* Storage can be unavailable in private browsers. */ }

  const clean = new URL(url.pathname, url.origin)
  if (campaigns.includes(campaign)) {
    clean.searchParams.set('utm_source', campaign)
    if (url.searchParams.get('utm_campaign') === 'launch') clean.searchParams.set('utm_campaign', 'launch')
    if (url.searchParams.get('utm_medium') === 'referral') clean.searchParams.set('utm_medium', 'referral')
  }
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments) }
  window.va('beforeSend', event => {
    return { ...event, url: clean.href }
  })
  const script = document.createElement('script')
  script.src = '/_vercel/insights/script.js'
  script.referrerPolicy = 'no-referrer'
  document.head.append(script)

  // Public site ID only. No Umami script or session replay runs on the page.
  const website = document.querySelector('meta[name="umami-website"]')?.content
  function sendUmami(name) {
    if (!website) return
    const payload = { website, hostname: clean.hostname, url: clean.pathname + clean.search,
      title: 'Mr Bugsy | ' + page, language: navigator.language }
    if (source === 'verification') payload.tag = 'verification'
    if (name) Object.assign(payload, {name, data:{page, source}})
    fetch('https://gateway.umami.is/api/send', {
      method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type':'application/json' },
      body: JSON.stringify({ type:'event', payload })
    }).catch(() => {})
  }
  sendUmami()

  const actions = new Set(['install_copy', 'prompt_copy', 'demo_start', 'demo_complete',
    'demo_lesson', 'report_download', 'package_click', 'github_click'])
  function track(action) {
    if (!actions.has(action)) return
    sendUmami(action)
    fetch('/api/activity', {
      method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, page, source })
    }).catch(() => {})
  }
  document.addEventListener('bugsy:activity', e => track(e.detail))
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]')
    if (!a) return
    if (a.pathname.endsWith('.tgz')) track('package_click')
    else if (a.hostname === 'github.com' && a.pathname === '/ishaanv1709/Mr-Bugsy') track('github_click')
  }, true)
})()
