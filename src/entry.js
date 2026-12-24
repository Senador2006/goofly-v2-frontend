import './utils/funnelAttribution'

if (window.location.pathname === '/') {
  // Validate HttpOnly sessions with the same refresh flow as the application.
  import('./services/api').then(async ({ default: api }) => {
    const response = await api.get('/users/me')
    const user = response.body?.data ?? response.data?.data ?? response.data
    if (user && user.kind !== 'guest') window.location.replace('/dashboard')
  }).catch(() => {
    // Anonymous and offline visitors can continue using the public page.
  })
} else {
  import('./main.jsx')
}
