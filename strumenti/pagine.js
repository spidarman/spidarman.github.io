'use strict';
/* da caricare per ultimo: mostra lo strumento scelto e spegne gli altri */
function mostra(){
  const h=location.hash.slice(1);vista=VISTE.includes(h)?h:'menu';
  for(const f of CHIUDI)f();
  sveglio(false);
  document.body.dataset.v=vista;
  for(const v of VISTE)$('v-'+v).hidden=v!==vista;
  document.querySelectorAll('nav a').forEach(a=>a.getAttribute('href')==='#'+vista?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  document.title=$('v-'+vista).querySelector('h1').textContent+' di Spidar';
  APRI[vista]?.();
  scrollTo(0,0);
}
addEventListener('hashchange',mostra);mostra();
