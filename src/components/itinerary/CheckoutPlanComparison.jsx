import { useState } from 'react'
import { Icon } from '../common/Icon'
import './checkout-plan-comparison.css'

const benefits = [
  ['calendar_month', 'Todos os dias, na ordem da viagem', 'Veja todas as paradas, horários e rotas do roteiro otimizado.'],
  ['edit', 'Ajuste os planos quando quiser', 'Edite as paradas e reorganize a ordem conforme seus planos mudam.'],
  ['directions_transit', 'Escolha como ir de uma parada à outra', 'Compare estimativas a pé, de carro e de transporte público quando houver dados.'],
  ['checklist', 'Prepare documentos e bagagem', 'Gere um checklist de documentos e uma lista de bagagem com IA para esta viagem.'],
  ['picture_as_pdf', 'Leve o roteiro em PDF', 'Exporte o planejamento para consultar durante a viagem.'],
]

function PlanDemo({ complete }) {
  return (
    <article className={`checkout-plan ${complete ? 'checkout-plan--complete' : ''}`}>
      <h3>{complete ? 'Plano Completo' : 'Grátis'}</h3>
      <div className="checkout-plan__demo" aria-hidden="true">
        <div className="checkout-plan__city">Paris</div>
        <div className="checkout-plan__days">
          <div className="checkout-plan__day">
            <span>Dia 1</span>
            <b>Torre Eiffel</b>
          </div>
          <div className="checkout-plan__day checkout-plan__day--next">
            <span>Dia 2</span>
            <b>{complete ? 'Louvre' : 'Bloqueado'}</b>
          </div>
        </div>
      </div>
      <p>{complete ? 'Roteiro inteiro, pronto para editar' : 'Prévia com horários e mapa'}</p>
    </article>
  )
}

export function CheckoutPlanComparison() {
  const [play, setPlay] = useState(0)
  return (
    <section className="checkout-compare" aria-labelledby="checkout-compare-title">
      <div className="checkout-compare__heading">
        <div>
          <h2 id="checkout-compare-title">Veja o que muda na sua viagem</h2>
          <p>Os dois planos no mesmo exemplo de Paris</p>
        </div>
        <button type="button" onClick={() => setPlay(value => value + 1)} aria-label="Rever animações da comparação">
          <Icon name="replay" aria-hidden="true" />
        </button>
      </div>
      <div key={play} className="checkout-compare__grid">
        <PlanDemo complete={false} />
        <PlanDemo complete />
      </div>
      <div className="checkout-benefits">
        <h3>O que você desbloqueia</h3>
        <ul>
          {benefits.map(([icon, title, description]) => (
            <li key={icon}>
              <span className="checkout-benefits__icon"><Icon name={icon} aria-hidden="true" /></span>
              <div><strong>{title}</strong><p>{description}</p></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
