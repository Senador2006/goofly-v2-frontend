import test from 'node:test'
import assert from 'node:assert/strict'
import ptBR from '../src/i18n/messages/pt-BR.js'

test('chaves TDV de layout existem em pt-BR', () => {
  assert.equal(ptBR.tdv.history_section, 'Lugares escolhidos')
  assert.equal(ptBR.tdv.undo_action, 'Desfazer última ação')
  assert.equal(ptBR.tdv.finalize_action, 'Montar meu roteiro')
  assert.equal(ptBR.tdv.photo_hint, undefined)
  assert.match(ptBR.tdv.empty_title, /Sem mais lugares/)
  assert.match(ptBR.tdv.retry, /Tentar de novo/)
})
