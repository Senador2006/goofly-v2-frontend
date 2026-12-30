import { Button } from '../../common/Button'

function NavButtons({ step, skipStay, hasAccommodation, loading, handleBack, handleNextClick, handleCreateTripClick, handleOptionalStepClick, mobile }) {
  return (
    <>
      <Button
        type="button"
        variant="secondary"
        onClick={handleBack}
        disabled={step === 1 || loading}
        className={mobile ? 'min-h-11 w-full' : undefined}
      >
        Voltar
      </Button>
      {step < 3 ? (
        <Button
          type="button"
          onClick={handleNextClick}
          className={mobile ? 'min-h-11 w-full' : undefined}
        >
          {step === 1 ? hasAccommodation ? 'Revisar hospedagem' : 'Escolher interesses' : skipStay ? 'Continuar sem hospedagem' : 'Próximo'}
        </Button>
      ) : (
        <Button
          type="button"
          disabled={loading}
          onClick={handleCreateTripClick}
          className={mobile ? 'min-h-11 w-full' : undefined}
        >
          {loading ? 'Salvando sua viagem...' : 'Escolher lugares'}
        </Button>
      )}
      {(step === 1 || step === 3) && (
        <button type="button" disabled={loading} onClick={handleOptionalStepClick}
          className={`${mobile ? 'col-span-2' : ''} min-h-11 text-sm font-semibold text-text-secondary underline underline-offset-4 disabled:opacity-40`}>
          {step === 1 ? 'Adicionar hospedagem (opcional)' : 'Mais preferências (opcional)'}
        </button>
      )}
    </>
  )
}

export function NewTripWizardNav({ mobile = false, ...props }) {
  if (mobile) {
    return (
      <>
        <div className="mobile-task-cta-spacer md:hidden" style={{ height: props.step === 1 || props.step === 3 ? '10rem' : undefined }} aria-hidden />
        <div className="mobile-task-cta md:hidden">
          <div className="grid grid-cols-2 gap-3">
            <NavButtons {...props} mobile />
          </div>
        </div>
      </>
    )
  }
  return (
    <div className="hidden md:flex flex-wrap gap-3 items-center justify-between mt-8 pt-6 border-t border-border-light dark:border-border-dark">
      <NavButtons {...props} />
    </div>
  )
}
