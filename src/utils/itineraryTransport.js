import { measureDisplayedRoute } from './itineraryMapRoute.js'

const NEW_YORK = {
  title: 'Prefira metrô nos trajetos urbanos',
  advice: 'Combine metrô e ônibus com caminhadas curtas. Para um roteiro pelos bairros da cidade, o carro alugado costuma adicionar trânsito e estacionamento.',
  source: 'https://www.nyctourism.com/NYCTourismOVM-090924.pdf#page=2',
  mode: 'transit',
}

const ORLANDO = {
  title: 'Compare carro e traslado',
  advice: 'Para parques, outlets e hospedagens espalhados, considere carro alugado e confira o estacionamento. Se o hotel oferece traslado para seus parques, compare os horários antes de alugar.',
  source: 'https://www.visitorlando.com/blog/post/affordable-transportation-orlando/',
  mode: 'driving',
}

const PARIS = {
  title: 'Combine caminhada com metrô',
  advice: 'Caminhe entre atrações próximas. Para cruzar bairros, compare metrô ou ônibus. Confira opções com menos escadas se estiver com malas ou precisar de acessibilidade.',
  source: 'https://parisjetaime.com/eng/article/public-transport-a555',
  mode: 'transit',
}

export function getTransportAdvice(city, country) {
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().trim()
  const name = normalize(city).split(',')[0].trim()
  const nation = normalize(country)
  const us = !nation || /^(estados unidos( da america)?|united states( of america)?|eua|usa|us)$/.test(nation)
  if (us && /^(new york( city)?|nyc|nova (york|iorque)|manhattan)$/.test(name)) return NEW_YORK
  if (us && name === 'orlando') return ORLANDO
  if ((!nation || /^(franca|france|fr)$/.test(nation)) && name === 'paris') return PARIS
  return {
    title: 'Compare as opções do trecho',
    advice: 'Caminhe entre paradas próximas. Em trechos longos, compare transporte público e carro, incluindo espera, baldeações e estacionamento.',
    mode: 'transit',
  }
}

export function transportDirectionsUrl(from, to, mode) {
  const params = new URLSearchParams({
    api: '1',
    origin: from.join(','),
    destination: to.join(','),
    travelmode: mode,
  })
  return `https://www.google.com/maps/dir/?${params}`
}

export function buildTransportLegs(stops) {
  const legs = []
  for (let index = 1; index < stops.length; index++) {
    const from = stops[index - 1]
    const to = stops[index]
    if (!from?.coords || !to?.coords || from.usedFallback || to.usedFallback) continue
    const { meters } = measureDisplayedRoute([{ positions: [from.coords, to.coords] }])
    if (meters < 10) continue
    legs.push({
      id: `${from.activityId}:${to.activityId}`,
      fromId: from.activityId,
      toId: to.activityId,
      label: `${from.name} → ${to.name}`,
      from: from.coords,
      to: to.coords,
      meters,
    })
  }
  return legs
}
