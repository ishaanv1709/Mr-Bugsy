// Accept only fixed labels. No database, cookies, forwarded URLs or raw payload logs.
const actions = new Set(['install_copy', 'prompt_copy', 'demo_start', 'demo_complete',
  'demo_lesson', 'report_download', 'package_click', 'github_click'])
const pages = new Set(['home', 'demo', 'docs', 'about', 'feature_request'])
const sources = new Set(['producthunt', 'github', 'reddit', 'x', 'direct', 'other', 'verification'])
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).end()
  if (req.headers.origin !== 'https://mr-bugsy.vercel.app') return res.status(403).end()
  if (req.headers['content-type'] !== 'application/json' || Number(req.headers['content-length']) > 180) return res.status(400).end()
  const { action, page, source } = req.body || {}
  if (!actions.has(action) || !pages.has(page) || !sources.has(source) ||
      Object.keys(req.body).length !== 3) return res.status(400).end()
  console.log('bugsy_activity', action, page, source)
  return res.status(204).end()
}
