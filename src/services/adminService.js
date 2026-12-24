import api from './api'

export const adminService = {
  getPlanningFunnel: (days, origin, traffic = 'customers', campaign = '') =>
    api.get('/admin/metrics/funnel', { params: { days, origin, traffic, campaign } }).then(res => res.body.data),
  getMetricsOverview: () =>
    api.get('/admin/metrics/overview').then((res) => res.body.data),
}
