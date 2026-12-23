/**
 * Mensagens em pt-BR.
 *
 * Estrutura: dot-notation por feature (ex.: `auth.login.title`).
 * Suporta interpolação: "Olá, {{name}}".
 *
 * Quando crescer (ou quando entrar EN/ES como prometido na doc do produto),
 * trocar este stub por `i18next` + `react-i18next`. As keys já estão no
 * formato compatível.
 */
export default {
  app: {
    base_title: 'Goofly v2 — Travel Planner',
    description:
      'Planejador inteligente de viagens com Tinder de Viagens, roteiro com IA, recomendações por interesse e checklist de documentos.'
  },

  guest: {
    banner: 'Visitante. A viagem fica neste navegador e some após 7 dias sem entrar.',
    banner_short: 'Some em 7 dias sem entrar.',
    new_trip:
      'Você está no modo visitante. Esta viagem fica neste navegador e some depois de 7 dias sem você entrar.',
    dismiss: 'Fechar aviso',
    login: 'Entrar',
    register: 'Criar conta',
    wall: 'Entre ou crie uma conta para continuar. A viagem feita como visitante entra na sua conta.',
    visitor: 'Visitante'
  },

  nav: {
    dashboard: 'Dashboard',
    trips: 'Minhas viagens',
    discover: 'Descobrir',
    memories: 'Memórias',
    settings: 'Configurações'
  },

  auth: {
    login: {
      title: 'Entrar',
      submit: 'Entrar',
      switch_to_register: 'Não tem conta? Crie agora'
    },
    register: {
      title: 'Criar conta',
      submit: 'Cadastrar',
      switch_to_login: 'Já tem conta? Entrar'
    },
    errors: {
      invalid_credentials: 'E-mail ou senha incorretos',
      generic: 'Não foi possível autenticar. Tente novamente.'
    }
  },

  trips: {
    title: 'Minhas viagens',
    new: 'Nova viagem',
    empty: {
      title: 'Você ainda não tem viagens',
      description: 'Crie sua primeira viagem para começar.'
    },
    status: {
      planejando: 'Planejando',
      ativa: 'Em andamento',
      concluida: 'Concluída'
    }
  },

  itinerary: {
    title: 'Roteiro',
    optimization_score: 'Score de otimização',
    free_locked: 'Faça upgrade para ver o roteiro completo'
  },

  tdv: {
    title: 'Tinder de viagem',
    likes_one: '{{count}} curtida',
    likes_other: '{{count}} curtidas',
    history_section: 'Lugares escolhidos',
    video_links_heading: 'Vídeos',
    video_link_label: 'Vídeo {{n}} · {{source}}',
    video_link_aria: 'Abrir vídeo {{n}} em nova aba',
    undo_action: 'Desfazer última ação',
    undo_loading: 'Desfazendo...',
    finalize_action: 'Montar meu roteiro',
    finalize_cta: 'Estou satisfeito — gerar roteiro',
    finalize_generating: 'Gerando roteiro...',
    finalize_preparing_title: 'Seu roteiro está sendo preparado',
    finalize_preparing_subtitle: 'Estamos organizando os lugares por dia e calculando os trajetos.',
    finalize_error: 'Não foi possível finalizar o Tinder',
    finalize_hint: 'Sem curtidas, o roteiro será gerado apenas com os dados do formulário.',
    conclude_title: 'Concluir planejamento',
    conclude_body:
      'Gere o roteiro com a IA a partir do formulário da viagem. O Tinder é opcional para indicar lugares que você prefere.',
    conclude_body_tdv:
      'A IA usa o formulário da viagem e, se houver, suas curtidas no Tinder.',
    conclude_cta: 'Gerar roteiro e ativar viagem',
    mock_banner: 'Modo demonstração — recomendações de exemplo (não são sugestões reais da IA).',
    empty_title: 'Sem mais lugares',
    fetching: 'Buscando lugares...',
    retry: 'Tentar de novo',
    agent_unavailable:
      'Não foi possível carregar recomendações. Verifique sua conexão ou tente novamente em instantes.',
    paid_batch_cap_title: 'Limite de descobertas desta viagem',
    paid_batch_cap_body:
      'Você explorou o máximo de recomendações do Tinder de Viagens nesta viagem. Use suas curtidas no Modificar Roteiro ou volte ao roteiro.',
    paid_batch_cap_back: 'Voltar ao roteiro',
    free_cap_title: 'Limite do modo gratuito',
    free_cap_body:
      'Você explorou até 10 lugares no Tinder gratuito. Gere o roteiro com o que curtiu ou desbloqueie o plano completo para continuar descobrindo.',
    free_cap_generate: 'Gerar roteiro',
    free_cap_unlock: 'Desbloquear plano completo',
    unlock_reload_title: 'Recarregando descobertas…',
    unlock_reload_body:
      'Seu plano completo já está ativo. Estamos buscando novas recomendações — se nada aparecer, tente de novo.',
    already_liked: 'Este lugar já recebeu seu like',
    skip: 'Pular',
    like: 'Adicionar ao roteiro',
    dislike: 'Não me interessa',
    intro_body:
      'Tinder de Viagem: Descubra seu estilo! Dê like nas experiências que você curte e deslike nas que não fazem seu estilo. Quando estiver satisfeito, dê um check ✓ e deixe a Goofly completar seu roteiro.',
    intro_understood: 'Entendido',
    intro_title: 'Tinder de viagem',
    intro_line: 'Um toque em cada lugar. O check monta o roteiro.',
    intro_start: 'Começar',
    intro_pill_no: 'Não',
    intro_pill_want: 'Quero',
    intro_pill_generate: 'Gera',
    coach_no_detail: 'Passo este lugar',
    coach_want_detail: 'Guardo para o roteiro',
    coach_generate_detail: 'A IA monta com o que você curtiu',
    coach_modify_detail: 'Abre suas curtidas no roteiro',
    coach_skip: 'Pular instrução',
    lock_warn_title: 'O Tinder ficará bloqueado',
    lock_warn_body:
      'Ao gerar o roteiro no modo gratuito, você perde o acesso à aba Tinder até desbloquear o planejamento completo desta viagem. Deseja continuar?',
    lock_warn_confirm: 'Gerar mesmo assim',
    lock_warn_cancel: 'Voltar',
    lock_tab_hint: 'Desbloqueie o planejamento para voltar a usar o Tinder',
    lock_banner_title: 'Tinder bloqueado',
    lock_banner_body:
      'A aba Tinder fica bloqueada no modo gratuito após gerar o roteiro. Desbloqueie o planejamento completo para voltar a explorar e modificar paradas.',
    unlock_tdv_ready_title: 'Tinder liberado',
    unlock_tdv_ready_body:
      'Toque na aba Tinder para abrir as descobertas sobre o roteiro e usar Modificar Roteiro com suas curtidas.',
    unlock_tdv_ready_cta: 'Abrir Tinder',
    modify_intro_body:
      'Agora suas curtidas entram no roteiro pelo Modificar Roteiro. Continue explorando no Tinder e, quando quiser, troque, inclua ou remova paradas com as picks que curtir.',
    modify_intro_understood: 'Entendi',
    modify_intro_title: 'Curtidas no roteiro',
    modify_intro_line: 'O check abre o Modificar Roteiro.',
    modify_intro_continue: 'Continuar',
    modify_intro_pill: 'Modifica', 
    modify_cta: 'Modificar Roteiro',
    modify_confirm_body:
      'Vamos abrir suas curtidas ao lado do roteiro para você inserir, remover ou trocar paradas. Nada é gerado pela IA — só você edita e conclui.',
    modify_panel_title: 'Curtidas para o roteiro',
    modify_panel_empty: 'Nenhuma curtida disponível para incluir. Explore no Tinder e volte aqui.',
    modify_panel_hint:
      'Arraste uma curtida para uma parada (trocar) ou para «Inserir aqui». Também pode selecionar e usar o botão. Remova paradas pela lixeira.',
    modify_insert: 'Inserir no dia atual',
    modify_insert_short: 'Inserir',
    modify_insert_zone: 'Inserir aqui',
    modify_drop_swap: 'Solte para trocar',
    modify_drop_insert: 'Solte para inserir neste dia',
    modify_tap_swap: 'Toque para trocar',
    modify_swap_hint: 'Toque numa parada do roteiro para trocar com a curtida selecionada, ou arraste a curtida até ela',
    modify_conclude: 'Concluir',
    modify_cancel: 'Cancelar',
    modify_saving: 'Salvando…',
    overlay_close: 'Fechar Tinder',
  },

  documents: {
    title: 'Documentos',
    obrigatorio: 'Obrigatório',
    opcional: 'Opcional',
    luggage: 'Lista de bagagem'
  },

  memories: {
    title: 'Memórias',
    empty: 'Nenhuma memória ainda. Faça upload de fotos da sua viagem.'
  },

  payment: {
    title: 'Planejamento Completo',
    cta: 'Ativar Planejamento Completo',
    success: 'Plano ativado com sucesso',
    failure: 'Falha ao processar — tente novamente'
  },

  common: {
    loading: 'Carregando…',
    save: 'Salvar',
    cancel: 'Cancelar',
    delete: 'Excluir',
    confirm: 'Confirmar',
    back: 'Voltar',
    next: 'Próximo',
    error: {
      generic: 'Algo deu errado. Tente novamente.',
      network: 'Sem conexão. Verifique sua internet.'
    }
  }
}
