import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'

test('modelo 3D agrupa peças, para em repouso e retoma o movimento da cabeça', async () => {
  const exports = {}
  vm.runInNewContext(readFileSync(new URL('../public/pagina-inicial/assets/three.min.js', import.meta.url), 'utf8'), { exports, module: { exports }, console: { warn() {} } })
  const frames = []
  const timers = new Map()
  const classes = new Set()
  const host = new EventTarget()
  host.classList = { contains: x => classes.has(x), add: x => classes.add(x), remove: x => classes.delete(x) }
  host.getBoundingClientRect = () => ({ width: 300, height: 360 })
  host.append = () => {}
  const document = new EventTarget()
  document.hidden = false
  document.querySelector = selector => selector === '.pilot .bot' ? host : {}
  let renderedScene, renders = 0, pieces = 0
  class Renderer {
    domElement = Object.assign(new EventTarget(), { setAttribute() {} })
    setClearColor() {} setPixelRatio() {} setSize() {}
    render(scene) { renderedScene = scene; renders++; pieces = 0; scene.traverse(o => { if (o.isMesh) pieces++ }) }
  }
  let clock = 1000, timerId = 0
  const look = { x: 0, y: 0 }
  const context = {
    window: { THREE: { ...exports, WebGLRenderer: Renderer } }, document, pilotLook: look,
    devicePixelRatio: 1, matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
    performance: { now: () => clock }, Event,
    setTimeout: (callback, delay) => { if (!delay) { queueMicrotask(callback); return 0 } timers.set(++timerId, callback); return timerId },
    clearTimeout: id => timers.delete(id), requestAnimationFrame: callback => { frames.push(callback); return frames.length },
    ResizeObserver: class { constructor(callback) { this.callback = callback } observe() { this.callback() } },
    IntersectionObserver: class { constructor(callback) { this.callback = callback } observe() { this.callback([{ isIntersecting: true }]) } },
  }
  await vm.runInNewContext(readFileSync(new URL('../public/pagina-inicial/piloto-3d.js', import.meta.url), 'utf8'), context)
  const flush = () => { const pending = frames.splice(0); clock += 40; pending.forEach(callback => callback(clock)) }
  flush()
  assert.equal(renders, 1)
  assert.ok(pieces < 30, `esperadas menos de 30 peças para renderizar, recebido ${pieces}`)
  assert.equal(frames.length, 0, 'não redesenha continuamente parado')
  assert.equal(timers.size, 1, 'mantém apenas o próximo piscar agendado')
  assert.ok(classes.has('has-model'))
  look.x = .8; look.y = .5
  host.dispatchEvent(new Event('pilot-look'))
  for (let i = 0; i < 50 && frames.length; i++) flush()
  const body = renderedScene.children.find(o => o.isGroup)
  const neck = body.children.find(o => o.isGroup && o.position.y === 1.85)
  assert.ok(neck.rotation.y > .3, 'cabeça acompanha o alvo')
  assert.equal(frames.length, 0, 'volta ao repouso depois de acompanhar o alvo')
  assert.ok(renders < 40)
})
