import api from './api'

export const adminService = {
  getPlanningFunnel: (days, origin) =>
    api.get('/admin/metrics/funnel', { params: { days, origin } }).then(res => res.body.data),
  getMetricsOverview: () =>
    api.get('/admin/metrics/overview').then((res) => res.body.data),
}
