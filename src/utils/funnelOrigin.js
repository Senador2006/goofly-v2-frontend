export function resolveFunnelOrigin(search, referrer, featured) {
  const params = new URLSearchParams(search)
  if (params.get('origem') === 'vsl') return 'vsl'
  try {
    const hostname = new URL(referrer).hostname
    if (hostname === 'goofly-vsl.goofly.com.br' || hostname === 'goofly-vsl.zanderokimasu.chatgpt.site') return 'vsl'
  } catch {
    // Navigation can omit the referrer.
  }
  if (params.get('origem') === 'guia') return 'guide'
  if (params.get('origem') === 'ajuda') return 'help'
  if (featured) return 'featured'
  if (params.get('origem') === 'home') return 'home'
  return 'direct'
}
