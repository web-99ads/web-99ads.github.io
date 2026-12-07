/* core/deck.js — extraído do v2. Escala 1920x1080, navegação, contadores, parallax, hover e animações. */
(function(){
  var stage=document.getElementById('stage'),
      slides=[].slice.call(stage.querySelectorAll('.slide')),
      dots=document.getElementById('dots'),count=document.getElementById('count'),
      i=0,hideT;

  function fit(){
    var s=Math.min(innerWidth/1920,innerHeight/1080);
    stage.style.transform='translate('+((innerWidth-1920*s)/2)+'px,'+((innerHeight-1080*s)/2)+'px) scale('+s+')';
    /* sobra da janela além do palco, em px do palco, de cada lado (0 em 16:9): para imagens que encostam na borda da página */
    stage.style.setProperty('--ex',((innerWidth/s-1920)/2).toFixed(2)+'px');
    stage.style.setProperty('--ey',((innerHeight/s-1080)/2).toFixed(2)+'px');
  }
  /* contagem de números: lê o texto original (ex.: "3,85%", "64.237", "36 Mi"), anima de 0 até o valor
     e termina SEMPRE com o texto original, então o repouso é idêntico ao Figma */
  var runId=0,noMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function parseNum(orig){
    var m=orig.match(/\d[\d.,]*/);if(!m)return null;
    var t=m[0],dec=0,val;
    if(t.indexOf(',')>-1){dec=t.length-t.lastIndexOf(',')-1;val=parseFloat(t.replace(/\./g,'').replace(',','.'))}
    else if(/^\d{1,3}(\.\d{3})+$/.test(t)){val=parseInt(t.replace(/\./g,''),10)}
    else val=parseInt(t,10);
    return {tok:t,dec:dec,val:val};
  }
  function fmt(v,dec){return v.toLocaleString('pt-BR',{minimumFractionDigits:dec,maximumFractionDigits:dec})}
  function runCounters(slide){
    var id=++runId;
    [].forEach.call(slide.querySelectorAll('.cnt'),function(el){
      if(el.dataset.orig===undefined)el.dataset.orig=el.textContent;
      var orig=el.dataset.orig,p=parseNum(orig);
      if(noMotion||!p){el.textContent=orig;return}
      var delay=+el.dataset.d||0,dur=+el.dataset.t||1500;
      el.textContent=orig.replace(p.tok,fmt(0,p.dec));
      setTimeout(function(){
        if(id!==runId)return;
        var t0=performance.now();
        (function tick(now){
          if(id!==runId)return;
          var k=Math.max(0,Math.min(1,(now-t0)/dur)),e=1-Math.pow(1-k,4);
          el.textContent=k<1?orig.replace(p.tok,fmt(p.val*e,p.dec)):orig;
          if(k<1)requestAnimationFrame(tick);
        })(t0);
      },delay);
    });
  }
  /* gotejamento (case 3): cada gota é sorteada (tamanho, leve deslocamento, tempo de formação e intervalo).
     Física: a gota engorda e afunda devagar na ponta (a queda começa JÁ em movimento, sem pausa) e depois acelera
     como queda livre (t²) até a madeira. A próxima gota começa a se formar quando a anterior se solta. */
  var dripTimer=0,dripSvg=null;
  function stopDrips(){
    clearTimeout(dripTimer);dripTimer=0;
    if(dripSvg){dripSvg.getAnimations({subtree:true}).forEach(function(a){a.cancel()});
      [].forEach.call(dripSvg.querySelectorAll('.slot'),function(g){g.style.transform='';delete g.dataset.busy});
      var pp=dripSvg.querySelector('.pu');pp.style.opacity='';pp.style.transform='';dripSvg=null}
  }
  function startDrips(slide){
    var svg=slide.querySelector('.drips');
    if(!svg||noMotion||document.body.classList.contains('still'))return;
    dripSvg=svg;
    var slots=[].slice.call(svg.querySelectorAll('.slot')),FALL=84,pu=svg.querySelector('.pu'),puS=0;
    function rnd(a,b){return a+Math.random()*(b-a)}
    function spawn(){
      var g=slots.filter(function(x){return !x.dataset.busy})[0];
      if(!g)return rnd(1.2,2);
      var G=rnd(2.6,4.4),F=rnd(.5,.62),T=G+F,size=rnd(.82,1.18),dx=rnd(-2.5,2.5);
      g.dataset.busy=1;
      g.style.transform='translate('+dx.toFixed(2)+'px,0)';
      var dr=g.querySelector('.dr'),th=g.querySelector('.th'),sp=g.querySelectorAll('.sp');
      var o=function(x){return Math.min(1,x/T)};
      var sc=function(x,y){return 'scale('+(x*size).toFixed(3)+','+(y*size).toFixed(3)+')'};
      /* gota: 1) cresce redonda; 2) estica e AFUNDA já acelerando; 3) cai em queda livre (t²) sem nenhuma parada.
         O tamanho sorteado escala só a gota; a queda sempre termina no mesmo ponto da madeira. */
      dr.animate([
        {offset:0,opacity:0,transform:'translateY(0px) '+sc(.2,.2),easing:'ease-out'},
        {offset:o(G*.12),opacity:1,transform:'translateY(0px) '+sc(.5,.5),easing:'ease-out'},
        {offset:o(G*.55),opacity:1,transform:'translateY(0px) '+sc(.9,.95),easing:'cubic-bezier(.45,.05,.9,.75)'},
        {offset:o(G),opacity:1,transform:'translateY(7px) '+sc(.95,1.22),easing:'cubic-bezier(.55,.085,.68,.53)'},
        {offset:1,opacity:1,transform:'translateY('+FALL+'px) '+sc(.9,1.34)}
      ],{duration:T*1000,fill:'none'});
      /* fio de chocolate que estica e se rompe quando a gota se solta */
      th.animate([
        {offset:0,opacity:0,transform:'scale('+size.toFixed(3)+',.2)'},
        {offset:o(G*.6),opacity:0,transform:'scale('+size.toFixed(3)+',.3)'},
        {offset:o(G*.7),opacity:.95,transform:'scale('+size.toFixed(3)+',.5)',easing:'ease-in'},
        {offset:o(G+F*.08),opacity:.95,transform:'scale('+size.toFixed(3)+',1.6)'},
        {offset:o(G+F*.14),opacity:0,transform:'scale('+size.toFixed(3)+',.2)'},
        {offset:1,opacity:0,transform:'scale('+size.toFixed(3)+',.2)'}
      ],{duration:T*1000,fill:'none'});
      /* ao tocar a madeira: respingo rápido + pocinha de chocolate (sem sombra, anel nem brilho) que some devagar */
      setTimeout(function(){
        if(!dripSvg)return;
        [].forEach.call(sp,function(c,k){
          var sx=(k?1:-1)*rnd(13,24),py=-rnd(10,17);
          c.animate([
            {opacity:1,transform:'translate(0,0)',easing:'ease-out'},
            {offset:.45,opacity:1,transform:'translate('+(sx*.55).toFixed(1)+'px,'+py.toFixed(1)+'px)',easing:'ease-in'},
            {offset:.9,opacity:1,transform:'translate('+sx.toFixed(1)+'px,0px)'},
            {opacity:0,transform:'translate('+sx.toFixed(1)+'px,0px)'}
          ],{duration:420,fill:'none'});
        });
        /* a pocinha NÃO some: surge na 1ª gota e cresce um pouco a cada gota nova, até um limite */
        var prev=puS,next=puS?Math.min(1.5,puS+.07*size):(.78+.18*size);
        puS=next;
        pu.style.opacity='.97';
        var an=pu.animate(prev?[
          {transform:'scale('+prev.toFixed(3)+')',easing:'ease-out'},
          {offset:.45,transform:'scale('+(next*1.05).toFixed(3)+')',easing:'ease-in-out'},
          {transform:'scale('+next.toFixed(3)+')'}
        ]:[
          {transform:'scale(.12)',easing:'cubic-bezier(.2,.8,.3,1)'},
          {offset:.6,transform:'scale('+(next*1.06).toFixed(3)+')',easing:'ease-in-out'},
          {transform:'scale('+next.toFixed(3)+')'}
        ],{duration:prev?520:420,fill:'none'});
        pu.style.transform='scale('+next.toFixed(3)+')';
      },T*1000);
      setTimeout(function(){delete g.dataset.busy},T*1000+450);
      /* próxima gota: começa a se formar quando esta se solta + intervalo aleatório (às vezes quase imediato) */
      return G+(Math.random()<.3?rnd(.1,.5):rnd(.8,3.2));
    }
    dripTimer=setTimeout(function again(){var next=spawn();dripTimer=setTimeout(again,next*1000)},3000);
  }
  /* balanço orgânico: soma de 3 oscilações com períodos que não se encaixam (6,3 s, 3,1 s e 1,9 s), fases sorteadas
     a cada visita e uma amplitude que "respira" devagar. Começa em 2,9 s (fim da entrada) com subida suave a partir de 0°. */
  var swayRaf=0,swayEl=null;
  function stopSway(){cancelAnimationFrame(swayRaf);swayRaf=0;if(swayEl){swayEl.style.transform='';swayEl=null}}
  function startSway(slide){
    var el=slide.querySelector('.sway');
    if(!el||noMotion||document.body.classList.contains('still'))return;
    swayEl=el;
    var T=Math.PI*2,p1=Math.random()*T,p2=Math.random()*T,p3=Math.random()*T,p4=Math.random()*T,t0=performance.now()+2900;
    (function tick(now){
      var t=(now-t0)/1000;
      if(t>=0){
        var r=Math.min(1,t/1.8);r=r*r*(3-2*r);
        var amp=.75+.25*Math.sin(t*T/11+p4);
        var a=(1.7*Math.sin(t*T/6.3+p1)+.8*Math.sin(t*T/3.1+p2)+.45*Math.sin(t*T/1.9+p3))*amp*r;
        el.style.transform='rotate('+a.toFixed(3)+'deg)';
      }
      swayRaf=requestAnimationFrame(tick);
    })(performance.now());
  }
  function go(n,push){
    i=Math.max(0,Math.min(slides.length-1,n));
    slides.forEach(function(el,k){el.classList.toggle('on',k===i)});
    runCounters(slides[i]);
    stopSway();startSway(slides[i]);
    stopDrips();startDrips(slides[i]);
    count.textContent=(i+1)+' / '+slides.length;
    if(push!==false){try{history.replaceState(null,'','#'+(i+1))}catch(e){}}
  }
  /* sem bolinhas de navegação: só anterior, próximo, contador e tela cheia (o #dots dos HTML fica vazio e oculto) */
  if(dots)dots.hidden=true;
  document.getElementById('prev').onclick=function(){go(i-1)};
  document.getElementById('next').onclick=function(){go(i+1)};
  /* tela cheia do próprio deck (Fullscreen API): não depende da tela cheia da janela do navegador */
  function toggleFull(){
    var d=document,el=d.documentElement;
    if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}
    else{var r=(el.requestFullscreen||el.webkitRequestFullscreen).call(el);if(r&&r.catch)r.catch(function(){})}
  }
  var fsb=document.createElement('button');
  fsb.id='full';fsb.setAttribute('aria-label','Tela cheia (F)');fsb.title='Tela cheia (F)';fsb.textContent='⛶';
  fsb.onclick=function(){toggleFull();fsb.blur()};
  document.getElementById('nav').appendChild(fsb);
  /* PDF da apresentação completa: baixa o arquivo indicado no <link rel="alternate" type="application/pdf"> do deck;
     sem ele, abre a impressão do navegador (o base.css tem o modo de impressão: 1 slide por página de 1920x1080) */
  var pdf=document.querySelector('link[rel="alternate"][type="application/pdf"]');
  var pdb=document.createElement('button');
  pdb.id='pdf';pdb.setAttribute('aria-label','Baixar a apresentação em PDF');pdb.title='Baixar PDF';
  pdb.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></svg>';
  pdb.onclick=function(){
    pdb.blur();
    if(pdf){var a=document.createElement('a');a.href=pdf.getAttribute('href');a.download=pdf.getAttribute('href').split('/').pop();document.body.appendChild(a);a.click();a.remove()}
    else print();
  };
  document.getElementById('nav').appendChild(pdb);
  /* na impressão, os contadores mostram o valor final (o texto original do Figma) */
  addEventListener('beforeprint',function(){runId++;[].forEach.call(stage.querySelectorAll('.cnt'),function(el){if(el.dataset.orig!==undefined)el.textContent=el.dataset.orig})});
  /* na impressão, tudo o que fica totalmente fora do palco (extensões de fundo para janelas que não são 16:9) é escondido:
     senão o Chrome acha a página mais larga que 1920px e encolhe todas as folhas do PDF */
  function markOff(){
    var R=stage.getBoundingClientRect(),k=R.width/1920;
    [].forEach.call(stage.querySelectorAll('.slide *'),function(el){
      var r=el.getBoundingClientRect();if(!r.width&&!r.height)return;
      var L=(r.left-R.left)/k,T=(r.top-R.top)/k,Rt=(r.right-R.left)/k,B=(r.bottom-R.top)/k;
      if(L>=1919||Rt<=1||T>=1079||B<=1)el.classList.add('pr-off');
    });
  }
  function unmarkOff(){[].forEach.call(stage.querySelectorAll('.pr-off'),function(el){el.classList.remove('pr-off')})}
  addEventListener('beforeprint',markOff);addEventListener('afterprint',unmarkOff);
  if(/[?&]print\b/.test(location.search))markOff();
  addEventListener('keydown',function(e){
    /* atalhos do navegador (ex.: ⌃⌘F, tela cheia do Chrome no Mac) não podem acionar o deck:
       sem isto o "F" do deck desfaz a tela cheia que o próprio navegador acabou de abrir */
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
    if(e.key==='ArrowRight'||e.key==='PageDown'||e.key===' '){e.preventDefault();go(i+1)}
    else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(i-1)}
    else if(e.key==='Home')go(0);else if(e.key==='End')go(slides.length-1);
    else if(e.key==='f'||e.key==='F')toggleFull();
  });
  var tx=null;
  addEventListener('touchstart',function(e){tx=e.touches[0].clientX},{passive:true});
  addEventListener('touchend',function(e){
    if(tx===null)return;var d=e.changedTouches[0].clientX-tx;tx=null;
    if(Math.abs(d)>50)go(i+(d<0?1:-1));
  });
  if(/[?&]still\b/.test(location.search))document.body.classList.add('still');
  var quiet=/[?&]nonav\b/.test(location.search);
  if(quiet)document.getElementById('nav').style.display='none';
  function reveal(){if(quiet)return;document.body.classList.add('show');clearTimeout(hideT);hideT=setTimeout(function(){document.body.classList.remove('show')},2200)}
  addEventListener('mousemove',reveal);addEventListener('touchstart',reveal,{passive:true});
  /* parallax: suaviza a posição do mouse (-1..1) e publica em --mx/--my no palco */
  var reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,tgx=0,tgy=0,cx=0,cy=0,raf=0;
  function loop(){
    cx+=(tgx-cx)*.07;cy+=(tgy-cy)*.07;
    stage.style.setProperty('--mx',cx.toFixed(4));stage.style.setProperty('--my',cy.toFixed(4));
    raf=(Math.abs(tgx-cx)>.001||Math.abs(tgy-cy)>.001)?requestAnimationFrame(loop):0;
  }
  if(!reduce)addEventListener('mousemove',function(e){
    tgx=(e.clientX/innerWidth-.5)*2;tgy=(e.clientY/innerHeight-.5)*2;
    if(!raf)raf=requestAnimationFrame(loop);
  });
  /* hover das fotos do resumo */
  [].forEach.call(stage.querySelectorAll('.rs-col'),function(col){
    var lbl=stage.querySelector('.rs-lbl[data-i="'+col.dataset.i+'"]');
    function set(on){col.classList.toggle('hov',on);if(lbl)lbl.classList.toggle('hov',on)}
    col.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')set(true)});
    col.addEventListener('pointermove',function(e){
      if(e.pointerType!=='mouse')return;
      var r=col.getBoundingClientRect();
      col.style.setProperty('--lx',(((e.clientX-r.left)/r.width-.5)*2).toFixed(3));
      col.style.setProperty('--ly',(((e.clientY-r.top)/r.height-.5)*2).toFixed(3));
    });
    col.addEventListener('pointerleave',function(){set(false);col.style.setProperty('--lx',0);col.style.setProperty('--ly',0)});
  });
  addEventListener('resize',fit);addEventListener('hashchange',function(){var n=parseInt(location.hash.slice(1),10);if(n)go(n-1,false)});
  fit();
  var h=parseInt(location.hash.slice(1),10);go(h?h-1:0,false);
  reveal();
})();
