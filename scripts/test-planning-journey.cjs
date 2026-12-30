const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const tripId = '11111111-1111-4111-8111-111111111111'
const user = { id:'22222222-2222-4222-8222-222222222222', name:'Visitante', role:'user', kind:'guest' }
const place = { id:'place-louvre', name:'Musée du Louvre', description:'Museu em Paris', lat:48.8606, lng:2.3376, image_urls:[] }
const itinerary = { activities:[{...place,title:place.name,day:1,startTime:'10:00',endTime:'12:00'}], optimization_score:90, optimizer_meta:{status:'completed'}, _access:{fullAccess:false,tripUnlocked:false,hiddenCount:3,visibleCount:1,totalCount:4} }

;(async () => {
  const { preview } = await import('vite')
  const server = await preview({preview:{host:'127.0.0.1',port:0,strictPort:false}})
  const address = 'http://127.0.0.1:'+server.httpServer.address().port
  const browser = await chromium.launch({channel:'msedge', headless:true})
  try {
    for (const viewport of [{width:1440,height:960},{width:390,height:844}]) {
    const page = await browser.newPage({viewport})
    page.setDefaultTimeout(9000)
    const errors = []
    page.on('pageerror', error=>errors.push({ message:error.message, stack:error.stack }))
    const steps = []
    let trip, ready = false, guest = false, paymentRequests = 0, createRequests = 0, finalizeRequests = 0
    let createResponded = false, nextScreenLoadedDuringCreate = false
    let sessionResolved = false, prematurePrefetch = 0, generationReads = 0, peakGenerationReads = 0, generationEpoch = 0
    const activeGenerationReads = new Map()
    page.on('request', request => {
      if (/\/assets\/Itinerary-[^/]+\.js/.test(request.url()) && !createResponded) nextScreenLoadedDuringCreate = true
    })
    const counts = {started:0,submitted:0,preview:0,checkout:0,paid:0}
    async function handleApi(route) {
      const req = route.request(), path = new URL(req.url()).pathname.split('/api/v1').at(-1)
      const post = req.method() === 'POST'
      const respond = (data, status = 200) => route.fulfill({status,json:{data}})
      if (path === '/auth/guest') { guest = true; return respond({user}) }
      if (path === '/users/me') return respond(guest ? user : null, guest ? 200 : 401)
      if (path === '/auth/refresh') return respond(null, 401)
      if (path === '/trips/funnel/events') {
        const event = req.postDataJSON()
        if (!steps.some(step => step.stage === event.stage)) { steps.push(event); counts[event.stage]++ }
        return respond({recorded:true})
      }
      if (path.includes('payments')) paymentRequests++
      if (path.includes('discover/session')) {
        await new Promise(resolve => setTimeout(resolve, 500))
        sessionResolved = true
        return route.fulfill({json:{data:[place,{...place,id:'place-opera',name:'Palais Garnier'}],totalLikes:0,placesSource:'agent',summary:{likedPlaces:[],dislikedPlaces:[]}}})
      }
      if (path.endsWith('/discover') && !sessionResolved) prematurePrefetch++
      if (path.includes('/discover')) return route.fulfill({json:{data:[place,{...place,id:'place-opera',name:'Palais Garnier'}],totalLikes:0,placesSource:'agent',summary:{likedPlaces:[],dislikedPlaces:[]}}})
      if (path.endsWith('/like')) return respond({totalLikes:1})
      if (path === '/trips' && post) {
        createRequests++
        trip = {...req.postDataJSON(),id:tripId,status:'planejando'}
        await new Promise(resolve => setTimeout(resolve, 700))
        createResponded = true
        return respond(trip,201)
      }
      if (path === '/trips/'+tripId+'/finalize-tdv') {
        finalizeRequests++
        assert.equal(guest,true)
        trip.status = 'ativa'
        ready = true
        return respond({trip,itinerary:{...itinerary,activities:[],optimization_score:null,optimizer_meta:{status:'running'}},optimizerPending:true})
      }
      if (path === '/trips/'+tripId) return respond(trip)
      if (path === '/trips/'+tripId+'/itinerary') {
        if (!ready) return respond({activities:[]})
        generationReads++
        const epoch = generationEpoch
        const active = (activeGenerationReads.get(epoch) || 0) + 1
        activeGenerationReads.set(epoch, active)
        peakGenerationReads = Math.max(peakGenerationReads, active)
        await new Promise(resolve => setTimeout(resolve, 250))
        activeGenerationReads.set(epoch, activeGenerationReads.get(epoch) - 1)
        return respond(generationReads < 4 ? {...itinerary,activities:generationReads > 1 ? itinerary.activities : [],optimization_score:null,optimizer_meta:{status:'running'}} : itinerary)
      }
      if (path.includes('planning-price')) return respond({amount:39.99})
      if (path.includes('google') || path.includes('maps')) return respond(null,503)
      return respond({})
    }
    async function install(page) {
      await page.route('https://www.goofly.com.br/**', async route => {
        const url = new URL(route.request().url())
        if (url.pathname.startsWith('/api/v1/')) return handleApi(route)
        if (url.pathname.startsWith('/pagina-inicial/') && route.request().resourceType()==='script') return route.abort()
        const path = route.request().isNavigationRequest() ? '/app.html' : url.pathname+url.search
        const res = await fetch(address+path)
        return route.fulfill({status:res.status,contentType:res.headers.get('content-type')||'text/plain',body:Buffer.from(await res.arrayBuffer())})
      })
      await page.route('https://goofly-v2-api-gateway.onrender.com/api/v1/**', route=>handleApi(route))
      await page.route(/https:\/\/(maps\.googleapis\.com|www\.googletagmanager\.com|connect\.facebook\.net)\//,route=>route.abort())
      // Fail closed: no external API, analytics, maps, images or payment provider is called.
      await page.route('**/*', route => ['www.goofly.com.br','goofly-v2-api-gateway.onrender.com'].includes(new URL(route.request().url()).hostname) ? route.fallback() : route.abort())
    }
    await install(page,false)
    await page.goto('https://www.goofly.com.br/trips/new?origem=vsl&qa=1',{waitUntil:'domcontentloaded'})
    const reject = page.getByRole('button',{name:'Recusar'})
    if (await reject.isVisible()) await reject.click()

    await page.getByRole('heading',{name:'Destinos e Datas'}).waitFor({timeout:20000})
    await page.getByRole('button',{name:'Escolher interesses',exact:true}).click()
    await page.getByText('Preencha a cidade', {exact:false}).first().waitFor()
    assert.equal(createRequests, 0)
    const city = page.getByPlaceholder('Digite a cidade')
    await city.fill('Paris')
    const country = page.getByPlaceholder('Ex: França')
    await country.fill('França')
    const year = String(new Date().getFullYear()+1)
    for (let i=0;i<2;i++) {
      for (const [name,value] of [['Dia',i===0?'10':'12'],['Mês','01'],['Ano',year]]) {
        const field=page.getByRole('textbox',{name,exact:true}).nth(i)
        await field.click()
        await field.pressSequentially(value)
      }
    }
    await page.getByRole('button',{name:'Escolher interesses',exact:true}).click()
    await page.getByRole('heading',{name:'Interesses e Preferências'}).waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true)
    assert.equal(await page.getByRole('heading',{name:'Preferências Detalhadas'}).count(),0)
    await page.getByRole('button',{name:'Escolher lugares',exact:true}).click()
    await page.getByText('Selecione pelo menos 1 interesse',{exact:false}).first().waitFor()
    await page.getByRole('button',{name:'Arte e Cultura'}).click()
    // Optional screens remain reachable, keep their values and do not submit the trip.
    await page.getByRole('button',{name:'Voltar',exact:true}).click()
    await page.getByRole('heading',{name:'Destinos e Datas'}).waitFor()
    await page.getByRole('button',{name:'Adicionar hospedagem (opcional)',exact:true}).click()
    await page.getByRole('heading',{name:'Locais de Estadia'}).waitFor()
    await page.getByRole('button',{name:'Continuar sem hospedagem',exact:true}).click()
    await page.getByRole('button',{name:'Mais preferências (opcional)',exact:true}).click()
    await page.getByRole('heading',{name:'Preferências Detalhadas'}).waitFor()
    await page.getByLabel('Orçamento total do roteiro (opcional)',{exact:true}).fill('500')
    await page.getByRole('button',{name:'Voltar',exact:true}).click()
    generationEpoch++
    await page.reload({waitUntil:'domcontentloaded'})
    await page.getByRole('heading',{name:'Interesses e Preferências'}).waitFor()
    assert.equal(createRequests, 0)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({path:`planning-interests-${viewport.width}.local.png`,fullPage:true})
    await page.getByRole('button',{name:'Escolher lugares',exact:true}).evaluate(button => { button.click(); button.click() })
    await page.getByRole('button',{name:'Quero conhecer',exact:true}).waitFor({timeout:20000})
    assert.equal(prematurePrefetch, 0)
    assert.equal(createRequests, 1)
    assert.equal(trip.budget, 500)
    assert.equal(nextScreenLoadedDuringCreate, true)
    await page.getByRole('button',{name:'Quero conhecer',exact:true}).click()
    await page.getByRole('button',{name:'Montar meu roteiro',exact:true}).click()
    assert.equal(finalizeRequests, 0)
    await page.getByText('Ao gerar o roteiro no modo gratuito', {exact:false}).first().waitFor()
    await page.getByRole('button',{name:'Gerar mesmo assim'}).click()
    await page.getByRole('status',{name:'Geração do roteiro em andamento'}).waitFor()
    await page.getByText('Musée du Louvre',{exact:true}).first().waitFor()
    assert.equal(counts.preview, 0)
    assert.notEqual(await page.evaluate(() => document.body.style.overflow),'hidden')
    assert.equal(await page.getByText('Nenhuma atividade ainda',{exact:true}).count(),0)
    await page.screenshot({path:`generation-live-${viewport.width}.local.png`,fullPage:true})
    // The old document's aborted request may finish on the server after a reload.
    // Assert one reader per live document; the job itself must still have one POST.
    generationEpoch++
    await page.reload({waitUntil:'domcontentloaded'})
    await page.getByRole('status',{name:'Geração do roteiro em andamento'}).waitFor({state:'hidden'})
    const unlock=page.locator('a[href^="/pagamento"]').first()
    await unlock.waitFor({timeout:11000}).catch(async error=>{console.log(page.url(),await page.locator('body').innerText(),steps,errors);throw error})
    assert.match(page.url(),/\/itinerary/)
    assert.equal(await page.getByText('Musée du Louvre',{exact:true}).first().isVisible(),true)
    for (let retry = 0; retry < 30 && !counts.preview; retry++) await page.waitForTimeout(100)
    await unlock.click()
    await page.waitForURL(/\/login\?returnTo=/,{timeout:10000})
    assert.match(decodeURIComponent(page.url()),/\/pagamento\?tripId=/)
    for (let retry = 0; retry < 30 && !counts.checkout; retry++) await page.waitForTimeout(100)
    assert.equal(steps.filter(step=>['started','submitted'].includes(step.stage)).every(step=>step.isTest===true),true)
    assert.deepEqual(['started','submitted','preview','checkout'].map(stage=>counts[stage]),[1,1,1,1])
    assert.equal(steps[0].origin,'vsl')
    assert.equal(paymentRequests,0)
    assert.equal(finalizeRequests,1)
    assert.equal(peakGenerationReads,1)
    const unexpected = errors.filter(({message,stack}) => message !== 'canceled' && !stack.includes('goofly-vsl.goofly.com.br'))
    assert.deepEqual(unexpected,[])
    await page.close()
    console.log(viewport.width, 'PASS TDV sem prefetch duplicado; paradas reais enquanto pendente, sem modal; refresh retoma sem POST; um poll por vez; prévia gratuita → login apenas no pagamento; origem VSL/QA; zero chamadas de pagamento')
    }
  } finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)) }
})().catch(error=>{console.error(error);process.exit(1)})
