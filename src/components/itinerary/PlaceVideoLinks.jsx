import { getVerifiedPlaceVideoUrls } from '../../utils/verifiedPlaceVideos'
import { Icon } from '../common/Icon'

function platformLabel(href) {
  const host = new URL(href).hostname.toLowerCase().replace(/^www\./, '')
  if (host === 'instagram.com' || host.endsWith('.instagram.com')) return 'Instagram'
  if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) return 'TikTok'
  if (host === 'youtube.com' || host.endsWith('.youtube.com') || host === 'youtu.be') return 'YouTube'
  return 'Vídeo'
}

export function PlaceVideoLinks({ place }) {
  const urls = [...new Set(getVerifiedPlaceVideoUrls(place))].filter(href => {
    try { return ['https:', 'http:'].includes(new URL(href).protocol) } catch { return false }
  })
  if (!urls.length) return null

  return (
    <div className="pointer-events-auto mt-2 flex max-w-full gap-2 overflow-x-auto pb-1" role="group" aria-label="Vídeos do local" onPointerDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}>
      {urls.map((href, index) => (
        <a key={href} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Ver vídeo ${index + 1} de ${place.name || 'este local'} no ${platformLabel(href)} (abre em nova aba)`} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-white/30 bg-black/50 px-3 text-xs font-semibold text-white hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <Icon name="play_circle" className="text-base" />
          {platformLabel(href)}{urls.length > 1 ? ` · ${index + 1}` : ''}
          <Icon name="open_in_new" className="text-sm" />
        </a>
      ))}
    </div>
  )
}
