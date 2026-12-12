(() => {
  const destinations = {
    Maldivas: [
      ['Ilha de Kuramathi','lugares/kuramathi.webp'],['Malé','lugares/male.webp'],['Hulhumalé','lugares/hulhumale.webp']
    ],
    Paris: [
      ['Torre Eiffel','paris-960.webp'],['Arco do Triunfo','lugares/arco.webp'],['Jardim de Luxemburgo','lugares/luxemburgo.webp']
    ],
    Bali: [
      ['Templo Ulun Danu Beratan','bali-960.webp'],['Tanah Lot','lugares/tanah-lot.webp'],['Templo de Uluwatu','lugares/uluwatu.webp']
    ]
  };
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function animate(el,keyframes,options) {
    if(motion.matches || !el.animate) return null;
    return el.animate(keyframes,options);
  }
  const links = $$('.benefit-switch a');
  const diagrams = $$('.explain-scene');
  const panels = $$('.benefit-panel');
  const board = $('.motion-board');
  let active = 0;
  let interest = 0;
  const choices = Array.from(document.querySelectorAll('[data-interest]'));
  function move(el, frames, duration, delay = 0) {
    animate(el, frames, {duration, delay, fill:'backwards', easing:'cubic-bezier(.2,.74,.23,1)'});
  }
  function explain(change = false) {
    board.getAnimations({subtree:true}).forEach(a => a.cancel());
    if (active === 0) {
      $$('.visit-bar').forEach((el,i) => move(el, [
        {opacity:0, transform:'translate('+(i===2?'-72':'35')+'px,-35px) rotate(-6deg)'},
        {opacity:1, transform:'none'}
      ], 660, (i%4)*100 + (i>=4?70:0)));
    }
    if (active === 1) {
      if(change) interest=1-interest;
      choices.forEach((button,i)=>button.setAttribute('aria-pressed', String(i===interest)));
      const tips=interest===0?['Orla e mirantes','Passeios à beira-mar']:['Museus e galerias','Patrimônio histórico'];
      $$('.interest-results span').forEach((el,i)=>{
        el.textContent=tips[i];
        move(el,[{opacity:0,transform:'translateY(-14px) scale(.94)'},{opacity:1,transform:'none'}],440,130+i*130);
      });
    }
    if (active === 2) {
      $$('.ticket-sheet li b').forEach((el,i)=>move(el,[{opacity:0,transform:'scale(.35)'},{opacity:1,transform:'scale(1)'}],330,180+i*260));
      move($('.ticket-sheet'),[{transform:'translateY(12px) rotate(-3deg)'},{transform:'none'}],550);
    }
    if (active === 3) {
      const stops=$$('.stop');
      const starts=stops.map(el=>el.getBoundingClientRect().left);
      if(change) $('.stops').append(...[...stops].reverse());
      stops.forEach((el,i)=>{
        const offset=starts[i]-el.getBoundingClientRect().left;
        move(el,[{opacity:change?1:0,transform:'translate('+offset+'px,'+(change&&i!==1?-12:0)+'px)'},{opacity:1,transform:'none'}],620,change?0:i*160);
      });
    }
  }
  choices.forEach((button, i) => {
    button.onclick = () => {
      interest = i;
      explain();
    };
  });
  function showBenefit(i) {
    active=i;
    links.forEach((link,j)=>j===i?link.setAttribute('aria-current','true'):link.removeAttribute('aria-current'));
    diagrams.forEach((el,j)=>el.hidden=j!==i);
    panels.forEach((el,j)=>el.hidden=j!==i);
    explain();
  }
  function fromHash(){
    const index=links.findIndex(link=>link.hash===location.hash);
    showBenefit(index<0?0:index);
  }
  links.forEach((link,i)=>link.onclick=e=>{e.preventDefault();history.replaceState(null,'',link.hash);showBenefit(i);});
  $$('[data-action]').forEach(button=>button.onclick=()=>explain(true));
  window.addEventListener('hashchange',fromHash);
  fromHash();
  const firstView=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){explain();firstView.disconnect();}
  },{threshold:.35});
  firstView.observe(board);
})();
