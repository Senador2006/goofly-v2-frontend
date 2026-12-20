import { useState } from 'react'
import { Icon } from '../common/Icon'
import './checkout-plan-comparison.css'

function PlanDemo({ complete }) {
  return (
    <article className={`checkout-plan ${complete ? 'checkout-plan--complete' : ''}`}>
      <h3>{complete ? 'Plano Completo' : 'Grátis'}</h3>
      <div className="checkout-plan__demo" aria-hidden="true">
        <div className="checkout-plan__track">
          <span className="checkout-plan__progress" />
          <span className="checkout-plan__dot" />
          <span className="checkout-plan__dot" />
          <span className="checkout-plan__dot" />
        </div>
        <div className="checkout-plan__days">
          <div className="checkout-plan__day">
            <b>Dia 1</b>
            <span>Torre Eiffel</span>
          </div>
          <div className="checkout-plan__day checkout-plan__day--next">
            <b>Dia 2</b>
            <span>{complete ? 'Louvre' : 'Bloqueado'}</span>
            <Icon name={complete ? 'check' : 'lock'} />
          </div>
        </div>
      </div>
      <p className="checkout-plan__caption">{complete ? 'Todos os dias e paradas' : 'Prévia do roteiro e do mapa'}</p>
      {complete ? <p className="checkout-plan__extras">Compare o transporte por trecho e use o assistente de documentos.</p>
        : <p className="checkout-plan__extras">Veja a prévia e escolha lugares no Tinder de viagem durante o planejamento.</p>}
    </article>
  )
}

export function CheckoutPlanComparison() {
  const [play, setPlay] = useState(0)
  return (
    <section className="checkout-compare" aria-labelledby="checkout-compare-title">
      <div className="checkout-compare__heading">
        <h2 id="checkout-compare-title">Veja a diferença no roteiro</h2>
        <button type="button" onClick={() => setPlay(value => value + 1)} aria-label="Rever animações da comparação">
          <Icon name="replay" aria-hidden="true" />
        </button>
      </div>
      <p className="checkout-compare__example">Exemplo de uma viagem a Paris</p>
      <div key={play} className="checkout-compare__grid">
        <PlanDemo complete={false} />
        <PlanDemo complete />
      </div>
    </section>
  )
}
