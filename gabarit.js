/* ==================================================================
   GABARIT — kit commun des apps d'Anthony · v1 (07/12/2026)
   Source : ~/Documents/Projets/Gabarit/kit/gabarit.js
   window.Gabarit = { couleurs, dock, jauges }
   Aucune dépendance. Ne bouge que des transform, une seule boucle
   d'image qui s'arrête quand tout est immobile.
   ================================================================== */
(function(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const $=s=>typeof s==='string'?document.querySelector(s):s;
const garder=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const lire=(k,d)=>{try{return Object.assign({},d,JSON.parse(localStorage.getItem(k)||'{}'))}catch(e){return Object.assign({},d)}};

/* ---------- Couleurs : palette (6 teintes nuit → pâle) → variables ---------- */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hex=a=>'#'+a.map(c=>Math.round(c).toString(16).padStart(2,'0')).join('');
const lum=h=>{const [r,g,b]=rgb(h).map(c=>{c/=255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
function couleurs(pal,opts){
  opts=opts||{};
  const s=document.documentElement.style,[nuit,sombre,moyen,accent,clair,pale]=pal;
  s.setProperty('--c-nuit',nuit);s.setProperty('--c-sombre',sombre);s.setProperty('--c-moyen',moyen);
  s.setProperty('--c-accent',accent);s.setProperty('--c-clair',clair);s.setProperty('--c-pale',pale);
  s.setProperty('--c-accent-rgb',rgb(accent).join(' '));
  s.setProperty('--c-encre',lum(accent)>.35?nuit:'#fff');
  /* barre d'état iPhone + barre de titre Chrome sur Mac = couleur exacte du fond */
  if(opts.themeColor!==false){
    const fond=opts.fond||hex(rgb(nuit).map(c=>c*.38));
    let m=document.querySelector('meta[name="theme-color"]');
    if(!m){m=document.createElement('meta');m.name='theme-color';document.head.appendChild(m)}
    m.content=fond;
  }
}

/* ---------- Dock + glissé + loupe ----------
   Gabarit.dock({
     dock:'#dock',            // <nav class="g-dock"><div class="g-tabs"><button class="g-tab">…svg…</button>…</div></nav>
     pager:'#pager',          // mode « pager » : écrans frères dans un .g-pager (défilement natif)
     zone:'main',             // ou mode « geste » : zone où glisser change d'écran (l'app change la vue dans onChange)
     actif:0, onChange:i=>{}, loupe:true, liquide:true, suivre:true
   }) → { aller(i), placer(i), reglages(o), detruire() }                                    */
function dock(o){
  const nav=$(o.dock),tabsEl=nav.querySelector('.g-tabs'),tabs=[...tabsEl.querySelectorAll('.g-tab')],N=tabs.length;
  const pager=o.pager?$(o.pager):null,zone=!pager&&o.zone?$(o.zone):null;
  const R={loupe:o.loupe!==false,liquide:o.liquide!==false};
  nav.insertAdjacentHTML('afterbegin','<span class="g-bulle" aria-hidden="true"><span class="g-bulle-in"><span class="g-lens"></span></span></span>');
  const bulle=nav.querySelector('.g-bulle'),bin=nav.querySelector('.g-bulle-in'),lens=nav.querySelector('.g-lens');
  lens.innerHTML=tabs.map(t=>`<span>${t.innerHTML}</span>`).join('');
  lens.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
  const cells=[...lens.children];
  let W=1,tw=1,x0=5,cur=clamp(o.actif||0,0,N-1),vis=cur,lastVis=cur,lastT=0,lift=0,str=0,raf=0;
  let drag=false,dragPos=0,pressing=false,handoff=false,dest=cur,press=null,geste=null;

  function mesure(){
    W=(pager||zone||document.documentElement).clientWidth||1;
    tw=tabs[0].offsetWidth||1;x0=tabsEl.offsetLeft+tabs[0].offsetLeft;
    bulle.style.width=tw+'px';lens.style.width=tw*N+'px';cells.forEach(c=>c.style.width=tw+'px');
    if(pager&&!drag)pager.scrollLeft=cur*W;
    plan();
  }
  const plan=()=>{if(!raf)raf=requestAnimationFrame(image)};
  function cible(){
    if(pager)return pager.scrollLeft/W;
    if(geste&&geste.h)return clamp(geste.base-geste.dx/W,-.3,N-.7);
    return dest;
  }
  function image(t){
    raf=0;const tg=cible();
    if(drag)vis=dragPos;
    else if(handoff||(!pager&&!(geste&&geste.h))){vis+=(dest-vis)*.22;if(Math.abs(dest-vis)<.003&&(!pager||Math.abs(tg-dest)<.01)){handoff=false;vis=pager?tg:dest}}
    else vis=tg;
    const dt=lastT?Math.max(8,t-lastT):16,v=(vis-lastVis)/dt;lastVis=vis;lastT=t;
    const bouge=Math.abs(v)>.0003;
    const lT=drag?1:pressing?.3:(bouge&&R.loupe)?.45:0;
    lift+=(lT-lift)*(lT>lift?.3:.12);
    const sT=R.liquide?Math.min(Math.abs(v)*60,.22):0;str+=(sT-str)*.25;
    dessiner();
    const a=Math.round(clamp(vis,0,N-1));
    if(a!==cur&&pager){cur=a;marquer();o.onChange&&o.onChange(a)}
    if(drag||handoff||bouge||(geste&&geste.h)||Math.abs(lift-lT)>.002||Math.abs(str-sT)>.002||Math.abs(dest-vis)>.003)plan();else lastT=0;
  }
  function dessiner(){
    const x=x0+vis*tw,sx=(1+.07*lift)*(1+str),sy=(1+.1*lift)*(1-str*.3);
    bulle.style.transform=`translate3d(${x}px,0,0)`;
    bin.style.transform=`scale(${sx},${sy})`;
    const m=R.loupe?1+.32*lift:1,c=x-x0+tw/2;
    lens.style.transform=`translate3d(${x0-x}px,0,0) translate(${c}px,26px) scale(${m/sx},${m/sy}) translate(${-c}px,-26px)`;
    const hw=tw*sx,ha=x-x0+tw/2-hw/2,hb=ha+hw;
    const mk=`linear-gradient(90deg,#000 ${ha}px,transparent ${ha+4}px,transparent ${hb-4}px,#000 ${hb}px)`;
    tabsEl.style.webkitMaskImage=mk;tabsEl.style.maskImage=mk;
  }
  function marquer(){tabs.forEach((b,k)=>b.setAttribute('aria-current',k===cur?'page':'false'))}
  function aller(i,silencieux){
    i=clamp(i,0,N-1);dest=i;
    if(pager){pager.scrollTo({left:i*W,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
    else{const ch=i!==cur;cur=i;marquer();if(ch&&!silencieux&&o.onChange)o.onChange(i)}
    plan();
  }
  /* l'app a changé d'écran d'elle-même (lien, routeur) : la bulle y va */
  function placer(i){i=clamp(i,0,N-1);dest=i;cur=i;marquer();if(pager)pager.scrollLeft=i*W;plan()}

  /* doigt sur le dock : toucher = aller ; maintenir et glisser = bulle soulevée + loupe */
  const indexA=px=>clamp(Math.floor((px-x0)/tw),0,N-1);
  const ev=[];const on=(el,n,f,p)=>{el.addEventListener(n,f,p);ev.push([el,n,f,p])};
  on(nav,'pointerdown',e=>{if(e.button>0||e.target.closest('.g-plus'))return;nav.setPointerCapture(e.pointerId);
    press={x:e.clientX,left:nav.getBoundingClientRect().left};pressing=true;plan()});
  on(nav,'pointermove',e=>{if(!press)return;const dx=e.clientX-press.x;
    if(!drag&&Math.abs(dx)>6){drag=true;handoff=false;nav.classList.add('g-leve')}
    if(drag){let p=(e.clientX-press.left-x0-tw/2)/tw;if(p<0)p*=.3;else if(p>N-1)p=N-1+(p-N+1)*.3;dragPos=p;plan()}});
  const fin=(e,annule)=>{if(!press)return;let i;
    if(drag){i=Math.round(clamp(dragPos,0,N-1));dest=i;handoff=true}else i=indexA(e.clientX-press.left);
    press=null;drag=false;pressing=false;nav.classList.remove('g-leve');if(!annule)aller(i);plan()};
  on(nav,'pointerup',e=>fin(e,false));on(nav,'pointercancel',e=>fin(e,true));
  tabs.forEach((b,k)=>on(b,'click',e=>{if(e.detail===0)aller(k)}));   // clavier

  if(pager){
    on(pager,'scroll',plan,{passive:true});
    on(pager,'touchstart',()=>{handoff=false},{passive:true});
    /* souris sur Mac : attraper l'écran */
    let md=null,bloque=false;
    on(pager,'pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;md={x:e.clientX,s:pager.scrollLeft,pts:[[e.clientX,performance.now()]],moved:false}});
    on(pager,'pointermove',e=>{if(!md)return;const dx=e.clientX-md.x;
      if(!md.moved&&Math.abs(dx)>4){md.moved=true;pager.setPointerCapture(e.pointerId);pager.classList.add('g-libre');handoff=false}
      if(md.moved){pager.scrollLeft=md.s-dx;md.pts.push([e.clientX,performance.now()]);if(md.pts.length>5)md.pts.shift()}});
    on(pager,'pointerup',()=>{if(!md)return;const m=md;md=null;if(!m.moved)return;
      const a=m.pts[0],b=m.pts[m.pts.length-1],v=(b[0]-a[0])/Math.max(1,b[1]-a[1]),dep=Math.round(m.s/W);
      let i=Math.round(pager.scrollLeft/W);if(Math.abs(v)>.35)i=v<0?dep+1:dep-1;
      aller(i);bloque=true;setTimeout(()=>bloque=false,0);
      const f=()=>pager.classList.remove('g-libre');'onscrollend' in window?pager.addEventListener('scrollend',f,{once:true}):setTimeout(f,500)});
    on(pager,'click',e=>{if(bloque){e.stopPropagation();e.preventDefault()}},true);
  }
  if(zone){
    /* mode geste : glisser horizontalement sur la zone change d'écran ; le défilement vertical reste natif */
    zone.style.touchAction='pan-y';
    const ignore=t=>t.closest('[data-g-ignore],input,textarea,select,[contenteditable],.g-dock,.g-pager');
    on(zone,'pointerdown',e=>{if(e.button>0||ignore(e.target))return;
      geste={x:e.clientX,y:e.clientY,dx:0,h:false,base:cur,t:performance.now(),id:e.pointerId}});
    on(zone,'pointermove',e=>{if(!geste||e.pointerId!==geste.id)return;const dx=e.clientX-geste.x,dy=e.clientY-geste.y;
      if(!geste.h){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){geste=null;return}
        if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.2){geste.h=true;handoff=false;try{zone.setPointerCapture(e.pointerId)}catch(_){}}}
      if(geste.h){geste.dx=dx;if(o.suivre!==false){zone.style.transition='none';zone.style.transform=`translate3d(${dx*.25}px,0,0)`}plan()}});
    const finG=annule=>{if(!geste)return;const g=geste;geste=null;
      if(o.suivre!==false){zone.style.transition='transform .3s cubic-bezier(.2,.8,.2,1)';zone.style.transform=''}
      if(!g.h||annule){plan();return}
      const v=g.dx/Math.max(1,performance.now()-g.t);let i=g.base;
      if(g.dx<-W*.22||v<-.45)i=g.base+1;else if(g.dx>W*.22||v>.45)i=g.base-1;
      vis=clamp(g.base-g.dx/W,-.3,N-.7);aller(i)};
    on(zone,'pointerup',()=>finG(false));on(zone,'pointercancel',()=>finG(true));
  }
  const ro=new ResizeObserver(mesure);ro.observe(nav);if(pager)ro.observe(pager);
  marquer();mesure();
  return{aller,placer,reglages(x){Object.assign(R,x);plan()},
    detruire(){ro.disconnect();ev.forEach(([el,n,f,p])=>el.removeEventListener(n,f,p));bulle.remove();tabsEl.style.maskImage=tabsEl.style.webkitMaskImage=''}};
}

/* ---------- Jauges Verre / Contraste ----------
   Gabarit.jauges({ conteneur:'#jauges', cle:'prospect', defauts:{verre:50,contraste:0} })
   Verre     → --lg-verre (0–100, lu par liquid-glass.js) : transparent ↔ dense
   Contraste → --g-contraste (0–1) : textes secondaires plus clairs + voile sous le texte des cartes .g-lisible */
function jauges(o){
  const cle='gabarit-'+(o.cle||'app'),D=Object.assign({verre:50,contraste:0},o.defauts||{});
  let v=lire(cle,D);const html=document.documentElement.style;
  const poser=()=>{html.setProperty('--lg-verre',v.verre);html.setProperty('--g-contraste',(v.contraste/100).toFixed(2));
    window.LiquidGlass&&window.LiquidGlass.apply&&window.LiquidGlass.apply()};
  poser();
  const c=o.conteneur&&$(o.conteneur);if(!c)return{valeurs:()=>v};
  c.classList.add('g-jauges');
  c.innerHTML=`
   <label class="g-jauge"><span class="g-jauge-l"><b>Verre</b><output data-o="verre"></output></span>
     <input type="range" min="0" max="100" step="1" data-k="verre" aria-label="Verre">
     <span class="g-jauge-b"><span>Transparent</span><span>Dense</span></span></label>
   <label class="g-jauge"><span class="g-jauge-l"><b>Contraste des cartes</b><output data-o="contraste"></output></span>
     <input type="range" min="0" max="100" step="1" data-k="contraste" aria-label="Contraste des cartes">
     <span class="g-jauge-b"><span>D'origine</span><span>Très lisible</span></span></label>
   <button type="button" class="g-raz">Revenir au réglage d'origine</button>`;
  const maj=()=>c.querySelectorAll('input').forEach(i=>{i.value=v[i.dataset.k];c.querySelector(`[data-o="${i.dataset.k}"]`).textContent=v[i.dataset.k]+' %'});
  c.addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;v[k]=+e.target.value;maj();poser();garder(cle,v)});
  c.querySelector('.g-raz').addEventListener('click',()=>{v=Object.assign({},D);maj();poser();garder(cle,v)});
  maj();return{valeurs:()=>v};
}

window.Gabarit={couleurs,dock,jauges,version:'1'};
})();
