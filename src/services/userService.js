import api from './api'

/**
 * Endpoint `/users/me/checkout-complete` (pagamento validado no servidor ou conta admin).
 * devolvem `{ message, ... }` sem chave `data`. O normalizador do `api.js`
 * mapeia o objeto inteiro para `body.data`, então `res.body.data` aqui é
 * sempre o payload utilizável.
 */
export const userService = {
  completeCheckout: (options = {}) =>
    api
      .post('/users/me/checkout-complete', {
        tripId: options.tripId,
        paymentApproved: options.paymentApproved === true,
        paymentStatus: options.paymentStatus,
      })
      .then((res) => res.body.data),

  /** Administrador: libera planejamento da viagem (validado no servidor por role). */
  activatePlanningAdmin: (tripId) =>
    api.post('/users/me/checkout-complete', { tripId }).then((res) => res.body.data),

  updateProfile: (userId, { name, email }) =>
    api.put(`/users/${userId}`, { name, email }).then((res) => res.body.data),
}
