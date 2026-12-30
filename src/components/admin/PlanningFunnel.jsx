import { useEffect, useState } from 'react'
import { adminService } from '../../services/adminService'

const stages = [
  ['started', 'Abriu o planejamento'],
  ['submitted', 'Criou a viagem'],
  ['preview', 'Visualizou o roteiro'],
  ['checkout', 'Chegou à etapa de pagamento'],
  ['paid', 'Pagamento aprovado'],
]
const loginStages = [
  ['checkout_login', 'Chegou ao login'],
  ['checkout_account', 'Entrou ou criou conta'],
  ['checkout_continued', 'Seguiu para o pagamento'],
]

const fieldClass = 'rounded-lg border border-border-light bg-background-light px-3 py-2 text-sm dark:border-border-dark dark:bg-card-dark dark:text-white'
const integer = new Intl.NumberFormat('pt-BR')
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })

function FunnelRows({ counts, rows, baseline }) {
  return (
    <ol className="divide-y divide-border-light dark:divide-border-dark">
      {rows.map(([key, label], index) => {
        const count = counts[key] ?? 0
        const previous = index > 0 ? counts[rows[index - 1][0]] : 0
        const share = baseline ? count / baseline : 0
        return (
          <li key={key} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:gap-5">
            <div className="flex items-center justify-between gap-2 text-sm text-foreground dark:text-white">
              <span>{label}</span>
              <strong className="tabular-nums">{integer.format(count)}</strong>
            </div>
            <div>
              <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div className="h-full rounded-full bg-primary" style={{ width: (share * 100) + '%' }} />
              </div>
              {previous > 0 && count <= previous && (
                <p className="mt-1 text-xs text-text-secondary">{percent.format(count / previous)} avançaram · {integer.format(previous - count)} ainda não avançaram</p>
              )}
              {previous > 0 && count > previous && <p className="mt-1 text-xs text-text-secondary">Cobertura diferente entre etapas; taxa indisponível.</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function PlanningFunnel() {
  const [days, setDays] = useState('30')
  const [origin, setOrigin] = useState('all')
  const [traffic, setTraffic] = useState('customers')
  const [campaign, setCampaign] = useState('')
  const [channel, setChannel] = useState('')
  const [guide, setGuide] = useState('')
  const [result, setResult] = useState(null)
  const filterKey = JSON.stringify([days, origin, traffic, campaign, channel, guide])

  useEffect(() => {
    let cancelled = false
    adminService.getPlanningFunnel(days, origin, traffic, campaign, channel, guide)
      .then(data => {
        if (!cancelled) setResult({ key: filterKey, counts: data?.counts, campaigns: data?.campaigns || [], guides: data?.guides || [] })
      })
      .catch(() => {
        if (!cancelled) setResult({ key: filterKey })
      })
    return () => { cancelled = true }
  }, [days, origin, traffic, campaign, channel, guide, filterKey])

  const current = result?.key === filterKey ? result : null
  const counts = current?.counts

  return (
    <section aria-labelledby="funnel-title" className="mb-8 rounded-2xl border border-border-light p-5 dark:border-border-dark sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="funnel-title" className="text-xl font-bold text-foreground dark:text-white">Funil de planejamento</h2>
          <p className="mt-1 text-sm text-text-secondary">Veja quantas tentativas avançam até a compra.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="grid gap-1 text-xs text-text-secondary">
            Período
            <select className={fieldClass} value={days} onChange={event => setDays(event.target.value)}>
              <option value="7">Últimos 7 dias</option>
              <option value="30">Últimos 30 dias</option>
              <option value="90">Últimos 90 dias</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs text-text-secondary">
            Dados
            <select className={fieldClass} value={traffic} onChange={event => { setTraffic(event.target.value); setCampaign('') }}>
              <option value="customers">Clientes (sem testes marcados)</option>
              <option value="tests">Somente testes</option>
              <option value="all">Clientes e testes</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs text-text-secondary">
            Campanha
            <select className={fieldClass} value={campaign} onChange={event => setCampaign(event.target.value)}>
              <option value="">Todas as campanhas</option>
              {[...new Set([...(result?.campaigns || []), ...(campaign ? [campaign] : [])])].map(name => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs text-text-secondary">
            Entrada no planejamento
            <select className={fieldClass} value={origin} onChange={event => setOrigin(event.target.value)}>
              <option value="all">Todas as origens</option>
              <option value="home">Página inicial</option>
              <option value="featured">Cidade em destaque</option>
              <option value="vsl">Página de vídeo (VSL)</option>
              <option value="guide">Guia de viagem</option><option value="help">Central de ajuda</option><option value="direct">Outras entradas / sem identificação</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs text-text-secondary">Canal de aquisição
            <select className={fieldClass} value={channel} onChange={event => setChannel(event.target.value)}>
              {Object.entries({ '': 'Todos os canais', organic_search: 'Busca orgânica', paid_search: 'Busca paga', paid_social: 'Redes sociais pagas', social: 'Redes sociais', email: 'E-mail', referral: 'Outro site', campaign: 'Outras campanhas', direct: 'Sem referência externa', unknown: 'Histórico sem canal' }).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs text-text-secondary">Guia antes do planejamento
            <select className={fieldClass} value={guide} onChange={event => setGuide(event.target.value)}>
              <option value="">Todos os guias</option>
              {[...new Set([...(result?.guides || []), ...(guide ? [guide] : [])])].map(path => <option key={path} value={path}>{path}</option>)}
            </select>
          </label>
        </div>
      </div>
      <div aria-live="polite" className="mt-5">
        {!current && <p className="text-sm text-text-secondary">Carregando funil…</p>}
        {current && !counts && <p className="text-sm text-red-600 dark:text-red-400">Não foi possível carregar o funil.</p>}
        {counts?.started === 0 && <p className="mb-3 text-sm text-text-secondary">Nenhuma tentativa para estes filtros.</p>}
        {counts && <FunnelRows counts={counts} rows={stages} baseline={counts.started} />}
        {counts?.tdv_opened != null && <section className="mt-5 rounded-xl border border-border-light p-4 dark:border-border-dark" aria-labelledby="tdv-generation-title">
          <h3 id="tdv-generation-title" className="text-base font-bold text-foreground dark:text-white">TDV e geração do roteiro</h3>
          <dl className="mt-3 grid gap-2 text-sm text-foreground dark:text-white">
            {[
              ['tdv_opened', 'Abriu o Tinder de viagem'], ['tdv_ready', 'Recebeu pelo menos um card'],
              ['generation_started', 'Solicitou a geração do roteiro'], ['generation_failed', 'Viu uma falha ou tempo esgotado na geração'],
            ].map(([key, label]) => <div className="flex justify-between gap-3" key={key}><dt>{label}</dt><dd className="font-bold tabular-nums">{integer.format(counts[key] || 0)}</dd></div>)}
          </dl>
          <p className="mt-3 text-xs text-text-secondary">Estas etapas têm medição nova; eventos antigos não foram reconstruídos. O TDV é opcional e as contagens não formam uma sequência obrigatória. Falha observada não é desistência.</p>
        </section>}
        {counts?.payment_form != null && <section className="mt-5 rounded-xl border border-border-light p-4 dark:border-border-dark" aria-labelledby="payment-ready-title">
          <h3 id="payment-ready-title" className="text-base font-bold text-foreground dark:text-white">Tela de pagamento disponível</h3>
          <p className="mt-2 text-sm text-foreground dark:text-white"><strong>{integer.format(counts.payment_form)}</strong> tentativas abriram a tela com a viagem selecionada e o preço carregado.</p>
          <p className="mt-2 text-xs text-text-secondary">Inclui quem já estava conectado. O histórico pode estar incompleto nessa etapa; não indica que uma cobrança foi enviada.</p>
        </section>}
        {counts?.checkout_login != null && (
          <section aria-labelledby="checkout-login-title" className="mt-5 rounded-xl border border-border-light p-4 dark:border-border-dark">
            <h3 id="checkout-login-title" className="text-base font-bold text-foreground dark:text-white">Login no pagamento</h3>
            <p className="mt-1 text-sm text-text-secondary">Tentativas de visitantes que abriram a tela de login ao seguir para o pagamento.</p>
            <FunnelRows counts={counts} rows={loginStages} baseline={counts.checkout_login} />
            {counts.checkout_account > 0 && (
              <p className="mt-2 text-xs text-text-secondary">
                E-mail e senha {integer.format(counts.checkout_login_method)} · Cadastro {integer.format(counts.checkout_register_method)} · Google {integer.format(counts.checkout_google_method)}
              </p>
            )}
            {counts.returning_payment_form > 0 && <p className="mt-2 text-xs text-text-secondary">{integer.format(counts.returning_payment_form)} tentativas chegaram à tela de pagamento já com uma conta conectada, sem passar pelo login nesta jornada.</p>}
          </section>
        )}
      </div>
      <p className="mt-4 text-xs text-text-secondary">Conta tentativas, não pessoas únicas ou todas as visitas ao site. O período considera o início de cada tentativa. Testes feitos com qa=1 ficam separados; registros anteriores podem conter testes sem marcação. Canal e guia valem para novas tentativas; histórico sem canal não é reclassificado. Sem referência externa também inclui navegadores que ocultam a origem.</p>
    </section>
  )
}
