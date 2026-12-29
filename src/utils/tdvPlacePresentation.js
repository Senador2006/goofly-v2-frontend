// O local só substitui o estabelecimento quando essa relação veio confirmada
// pelo servidor. Não usa venueName/operatorName sugeridos livremente pela IA.
export function getTdvPlacePresentation(place) {
  const identity = place?.placeIdentity
  const name = String(identity?.displayName || place?.name || '').trim()
  const operator = String(identity?.operatorName || '').trim()
  return { name, operator: operator && operator.toLocaleLowerCase() !== name.toLocaleLowerCase() ? operator : '' }
}
