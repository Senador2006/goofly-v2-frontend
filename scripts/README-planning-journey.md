# Teste isolado da jornada de planejamento

Execute a partir da raiz do frontend:

```sh
npm run build
node scripts/test-planning-journey.cjs
```

O teste usa Playwright com Microsoft Edge. Caso o Playwright esteja disponível fora deste projeto, defina `PLAYWRIGHT_MODULE` com o caminho do módulo. Não há nova dependência de produção.

O Vite Preview serve o build de produção local, incluindo o documento `app.html` específico do aplicativo. As URLs públicas no navegador são interceptadas e resolvidas pelo servidor local; as APIs respondem com fixtures. Qualquer outro host é bloqueado. Nenhum pedido chega à produção, aos agentes, ao Google Maps ou ao provedor de pagamento.

Em desktop (1440 × 960) e celular (390 × 844), verifica:

- Campos obrigatórios, caminho direto de destino/datas para interesses e acesso às telas opcionais.
- Retorno, preservação do orçamento e recuperação do rascunho após recarregar.
- Criação única sob dois cliques, sem criar viagem ao abrir opções.
- Importação da próxima tela antes de terminar a resposta de criação artificialmente atrasada.
- TDV, aviso de bloqueio no gratuito e uma confirmação antes de gerar a prévia.
- Roteiro sem login, login somente ao acessar o pagamento, origem VSL e tentativa de QA.
- Etapas principais do funil, uma finalização e nenhuma chamada ao pagamento.
- Primeira busca sem prefetch concorrente; resultados pendentes visíveis sem modal; refresh retoma a mesma geração com apenas um poll em voo e sem novo POST.

As imagens `planning-interests-*.local.png` são artefatos locais. O teste usa o fallback manual porque o Maps está bloqueado de propósito. As durações das fixtures não representam a latência real dos agentes. Este teste não certifica o provedor de pagamento, nem substitui a conferência do deploy.
