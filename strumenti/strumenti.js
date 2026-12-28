'use strict';
const $=id=>document.getElementById(id),RAD=Math.PI/180;
const num=(x,d=0)=>x.toLocaleString('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d});
const leggi=s=>{s=s.trim().replace(/\s/g,'');if(s.includes(',')||/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'').replace(',','.');return s===''?NaN:Number(s)};
const ricorda=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('strumenti-'+k));v===null?localStorage.removeItem('strumenti-'+k):localStorage.setItem('strumenti-'+k,JSON.stringify(v))}catch{return null}};
const VISTE=['menu','bussola','livella','altimetro','metronomo'];
let vista='menu';

/* schermo acceso mentre uno strumento lavora */
let veglia=null,vuoleVeglia=false;
async function sveglio(si){
  vuoleVeglia=si;
  if(!si){veglia?.release().catch(()=>{});veglia=null;return}
  if(veglia||!navigator.wakeLock||document.hidden)return;
  try{const w=await navigator.wakeLock.request('screen');
    if(!vuoleVeglia){w.release();return}
    veglia=w;w.addEventListener('release',()=>{if(veglia===w)veglia=null})}catch{}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&vuoleVeglia)sveglio(true)});

/* sensori di orientamento, condivisi da bussola e livella */
let ascolto=null,attesa=0;
const angoloSchermo=()=>screen.orientation?.angle??window.orientation??0;
function spegniSensori(){
  if(ascolto){removeEventListener('deviceorientation',ascolto);removeEventListener('deviceorientationabsolute',ascolto);ascolto=null}
  clearTimeout(attesa);
}
function accendiSensori(usa,manca){
  spegniSensori();
  let visto=false;
  ascolto=e=>{if(usa(e)&&!visto){visto=true;clearTimeout(attesa);sveglio(true)}};
  addEventListener('deviceorientation',ascolto);
  addEventListener('deviceorientationabsolute',ascolto);
  attesa=setTimeout(()=>{if(!visto)manca()},3000);
}
/* alcuni browser danno i dati subito, altri solo dopo un tocco: ascolto comunque e, se esiste, offro anche il pulsante */
const chiedePermesso=()=>typeof window.DeviceOrientationEvent?.requestPermission==='function';
const concesso={};
function preparaSensori(pre,usa,testoManca){
  const b=$(pre+'-a'),m=$(pre+'-m'),cerca='Cerco i sensori…';
  const via=()=>{
    b.hidden=!chiedePermesso()||!!concesso[pre];m.textContent=b.hidden?cerca:'';
    accendiSensori(e=>{const ok=usa(e);if(ok){b.hidden=true;if(m.textContent===cerca)m.textContent=''}return ok},()=>{if(b.hidden)m.textContent=testoManca});
  };
  b.onclick=async()=>{
    let r;try{r=await DeviceOrientationEvent.requestPermission(pre==='bu')}catch{r='denied'}
    if(r==='granted'){concesso[pre]=true;if('v-'+vista===b.closest('section').id&&!b.hidden)via()}
    else m.textContent='Non ho avuto accesso ai sensori. Dal telefono, chiudi del tutto la scheda, riaprila e premi Consenti quando te lo chiede. I computer di solito questi sensori non li hanno.';
  };
  via();
}

/* bussola */
const VENTI=[['N','nord','Tramontana'],['NE','nord-est','Grecale'],['E','est','Levante'],['SE','sud-est','Scirocco'],['S','sud','Ostro'],['SO','sud-ovest','Libeccio'],['O','ovest','Ponente'],['NO','nord-ovest','Maestrale']];
{
  let h='';
  for(let a=0;a<360;a+=5){const g=a%30===0;h+=`<path d="M0 -${g?122:130}V-140" transform="rotate(${a})" stroke="#1a1240" stroke-width="${g?3:1.5}"/>`}
  for(let a=0;a<360;a+=30)if(a%90)h+=`<text transform="rotate(${a}) translate(0 -104)" text-anchor="middle" font-size="15" font-weight="700" fill="#1a1240">${a}</text>`;
  ['N','E','S','O'].forEach((c,i)=>h+=`<text transform="rotate(${i*90}) translate(0 -94)" text-anchor="middle" font-family="Besley,Georgia,serif" font-size="32" font-weight="900" fill="${i?'#1a1240':'#c2185b'}">${c}</text>`);
  h+='<path d="M0 -84L17 0h-34z" fill="#ff5fa8"/><path d="M0 84L17 0h-34z" fill="#5a2be0"/><circle r="8" fill="#1a1240"/>';
  $('bu-rosa').innerHTML=h;
}
let rotta=null;
/* direzione della parte alta dello schermo, in gradi dal nord in senso orario */
function direzione(e){
  let d;
  if(typeof e.webkitCompassHeading==='number'&&!isNaN(e.webkitCompassHeading)){if(e.webkitCompassAccuracy<0)return null;d=e.webkitCompassHeading}
  else if(e.absolute&&e.alpha!=null){d=-e.alpha;if(Math.abs(e.beta)>90)d+=180}
  else return null;
  return((d+angoloSchermo())%360+360)%360;
}
function usaBussola(e){
  if(e.webkitCompassAccuracy<0){$('bu-m').textContent='La bussola del telefono va tarata: muovilo disegnando un otto nell\'aria.';return true}
  const d=direzione(e);if(d===null)return false;
  if(rotta===null)rotta=d;else rotta+=(((d-rotta)%360+540)%360-180)*.25;
  const g=((Math.round(rotta)%360)+360)%360,v=VENTI[Math.round(g/45)%8];
  $('bu-rosa').setAttribute('transform',`rotate(${-rotta})`);
  $('bu-g').textContent=`${g}° ${v[0]}`;
  $('bu-d').textContent=`Verso ${v[1]}, la direzione ${/^[AEIOU]/.test(v[2])?"dell'":v[2]==='Scirocco'?'dello ':v[2]==='Tramontana'?'della ':'del '}${v[2]}`;
  const piatto=Math.cos(e.beta*RAD)*Math.cos(e.gamma*RAD)>.6;
  const t=piatto?'':'Tieni il telefono più piatto per una lettura giusta.';
  if($('bu-m').textContent!==t)$('bu-m').textContent=t;
  return true;
}
function apriBussola(){
  rotta=null;$('bu-g').textContent='';$('bu-d').textContent='';$('bu-rosa').removeAttribute('transform');
  preparaSensori('bu',usaBussola,'Questo dispositivo non ha una bussola, o il browser non la rende disponibile. I computer di solito non ce l\'hanno: apri questa pagina dal telefono.');
}

/* livella */
let bolla=null,tara=ricorda('livella'),prima=null,grezzo=null;
/* direzione dell'alto vista dallo schermo: x a destra, y verso l'alto dello schermo, z fuori dallo schermo */
function alto(e){
  const b=e.beta*RAD,g=e.gamma*RAD;
  return[-Math.cos(b)*Math.sin(g),Math.sin(b),Math.cos(b)*Math.cos(g)];
}
const gradi=x=>Math.asin(Math.max(-1,Math.min(1,x)))/RAD;
function usaLivella(e){
  if(e.beta==null||e.gamma==null)return false;
  if(e.type==='deviceorientationabsolute')return false;
  const u=alto(e);
  bolla=bolla?bolla.map((v,i)=>v+(u[i]-v)*.2):u;
  grezzo=bolla.slice(0,2);
  $('li-t').disabled=!(Math.abs(bolla[2])>.9);
  const piano=Math.abs(bolla[2])>.7;
  let[x,y]=bolla;
  if(piano&&tara){x-=tara[0];y-=tara[1]}
  const s=angoloSchermo()*RAD;[x,y]=[x*Math.cos(s)-y*Math.sin(s),x*Math.sin(s)+y*Math.cos(s)];
  let ang,testo,giro=0;
  if(piano){
    const ax=gradi(x),ay=gradi(y);ang=Math.min(90,Math.hypot(ax,ay));
    const k=Math.min(1,10/(ang||1))*7.4;
    $('li-b2').setAttribute('cx',ax*k);$('li-b2').setAttribute('cy',36-ay*k);
    $('li-b1').setAttribute('cx',Math.max(-1,Math.min(1,ax/10))*108);
    const p=[];if(Math.abs(ax)>=.3)p.push(ax>0?'destra':'sinistra');if(Math.abs(ay)>=.3)p.push(ay>0?'il bordo in alto':'il bordo in basso');
    testo=p.length?`Più alto verso ${p.join(' e ')}`:'';
  }else{
    const a=Math.atan2(x,y)/RAD;giro=Math.round(a/90)*90;const d=a-giro;ang=Math.abs(d);
    $('li-b1').setAttribute('cx',Math.max(-1,Math.min(1,d/10))*108);
    testo=ang>=.3?'La bolla va verso il lato più alto':'';
  }
  $('li-tutto').setAttribute('transform',`rotate(${giro})`);
  $('li-tondo').setAttribute('opacity',piano?1:.25);
  $('li-tubo').setAttribute('opacity',piano?.25:1);
  const ok=ang<.3;
  $('li-g').textContent=ok?'In bolla':num(ang,1)+'°';$('li-d').textContent=testo;
  return true;
}
function apriLivella(){
  bolla=prima=null;$('li-g').textContent='';$('li-d').textContent='';$('li-t').disabled=true;$('li-t').textContent='Prima misura';$('li-tm').textContent='';$('li-z').hidden=!tara;
  preparaSensori('li',usaLivella,'Questo dispositivo non ha i sensori di movimento, o il browser non li rende disponibili. Apri questa pagina dal telefono.');
}
$('li-t').onclick=()=>{
  if(!prima){prima=grezzo;$('li-t').textContent='Seconda misura';$('li-tm').textContent='Fatto. Ora gira il telefono di mezzo giro sullo stesso punto e premi Seconda misura.';return}
  const t=[(prima[0]+grezzo[0])/2,(prima[1]+grezzo[1])/2];prima=null;$('li-t').textContent='Prima misura';
  if(Math.hypot(...t)>Math.sin(5*RAD)){$('li-tm').textContent='Le due misure non tornano. Riprova girando il telefono di mezzo giro esatto, senza spostarlo.';return}
  tara=t;ricorda('livella',t);$('li-z').hidden=false;$('li-tm').textContent=`Taratura salvata: correggo ${num(gradi(Math.hypot(...t)),1)}°.`;
};
$('li-z').onclick=()=>{tara=null;ricorda('livella',null);$('li-z').hidden=true;$('li-tm').textContent='Taratura tolta.'};

/* altimetro */
{
  let h='';
  for(let i=0;i<50;i++){const g=i%5===0;h+=`<path d="M0 -${g?126:134}V-144" transform="rotate(${i*7.2})" stroke="#fff" stroke-width="${g?4:1.5}"/>`}
  for(let i=0;i<10;i++){const a=i*36*RAD;h+=`<text x="${Math.sin(a)*106}" y="${-Math.cos(a)*106+9}" text-anchor="middle" font-size="26" font-weight="800" fill="#fff">${i}</text>`}
  $('al-q').innerHTML=h+'<text y="58" text-anchor="middle" font-size="13" font-weight="700" fill="#ffc933">centinaia di metri</text>';
}
let segue=null,gps=null,posto=null,taraA=ricorda('altimetro')||0;
function quota(m,sotto){
  $('al-g').textContent=num(Math.round(m))+' m';$('al-d').textContent=sotto;
  $('al-l2').setAttribute('transform',`rotate(${m*.36})`);$('al-l1').setAttribute('transform',`rotate(${m*.036})`);
}
function fermaGps(){if(segue!==null){navigator.geolocation.clearWatch(segue);segue=null}$('al-a').textContent='Misura con il GPS'}
const mostraGps=()=>quota(gps.m+taraA,(taraA?'Quota dal GPS, tarata':'Quota dal GPS')+(gps.p?`, precisione ±${num(Math.max(1,Math.round(gps.p)))} m`:''));
$('al-a').onclick=()=>{
  const m=$('al-m');
  if(segue!==null){fermaGps();sveglio(false);m.textContent=gps?'Misura ferma.':'';return}
  if(!navigator.geolocation){m.textContent='Questo browser non dà accesso alla posizione. Puoi calcolare la quota dalla pressione.';return}
  m.textContent='Cerco i satelliti…';$('al-a').textContent='Ferma';sveglio(true);
  segue=navigator.geolocation.watchPosition(p=>{
    if(segue===null)return;
    const c=p.coords;posto=[c.latitude,c.longitude];$('al-t').hidden=false;
    if(c.altitude==null){if(!gps)m.textContent='So dove sei, ma questo dispositivo non misura la quota. Premi Quota del terreno per leggerla dalla mappa del rilievo.';return}
    gps={m:c.altitude,p:c.altitudeAccuracy};m.textContent='';mostraGps();
  },e=>{
    if(e.code===1){fermaGps();sveglio(false);m.textContent='Non ho il permesso di usare la posizione. Consentilo nelle impostazioni del browser e riprova, oppure calcola la quota dalla pressione.'}
    else if(!gps&&!posto)m.textContent='Non trovo ancora la posizione. Spostati all\'aperto e aspetta qualche secondo.';
  },{enableHighAccuracy:true,maximumAge:5000,timeout:30000});
};
$('al-t').onclick=async()=>{
  const m=$('al-m');fermaGps();sveglio(false);m.textContent='Leggo la mappa del rilievo…';
  try{
    const r=await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${posto[0].toFixed(4)}&longitude=${posto[1].toFixed(4)}`);
    const h=(await r.json()).elevation?.[0];if(!r.ok||typeof h!=='number'||isNaN(h))throw 0;
    m.textContent='';quota(h,'Quota del terreno, dalla mappa del rilievo');
  }catch{m.textContent='Il servizio del rilievo non risponde. Controlla la connessione e riprova.'}
};
$('al-f1').onsubmit=e=>{
  e.preventDefault();const v=leggi($('al-v').value),m=$('al-tm');
  if(isNaN(v)||v<-500||v>9000){m.textContent='Scrivi la quota in metri, per esempio 1250.';return}
  if(!gps){m.textContent='Prima premi Misura con il GPS e aspetta la quota.';return}
  taraA=v-gps.m;ricorda('altimetro',taraA);$('al-z').hidden=false;mostraGps();
  m.textContent=`Taratura salvata: ${taraA<0?'tolgo':'aggiungo'} ${num(Math.abs(Math.round(taraA)))} m a ogni lettura.`;
};
$('al-z').onclick=()=>{taraA=0;ricorda('altimetro',null);$('al-z').hidden=true;$('al-tm').textContent='Taratura tolta.';if(gps)mostraGps()};
/* formula barometrica dell'atmosfera standard, valida fino a 11 km */
const daPressione=(p,p0)=>44330.77*(1-Math.pow(p/p0,.190263));
$('al-f2').onsubmit=e=>{
  e.preventDefault();const p=leggi($('al-p').value),p0=leggi($('al-p0').value),m=$('al-pm');
  if(!(p>=225&&p<=1090&&p0>=900&&p0<=1090)){m.textContent='Scrivi due pressioni in hPa, per esempio 900 qui e 1013 al mare.';return}
  fermaGps();sveglio(false);$('al-m').textContent='';
  const h=daPressione(p,p0);quota(h,'Quota dalla pressione');m.textContent=`Con ${num(p,p%1?1:0)} hPa sei a circa ${num(Math.round(h))} m.`;
};
function apriAltimetro(){$('al-z').hidden=!taraA;$('al-m').textContent=''}

/* metronomo */
const TEMPI=[[40,'Grave'],[60,'Largo'],[66,'Larghetto'],[76,'Adagio'],[108,'Andante'],[120,'Moderato'],[156,'Allegro'],[176,'Vivace'],[200,'Presto'],[999,'Prestissimo']];
let bpm=90,misura=4,audio=null,timer=0,raf=0,prossimo=0,conta=0,coda=[],colpi=[];
const fermo=matchMedia('(prefers-reduced-motion:reduce)');
function mostraBpm(v){
  bpm=Math.max(30,Math.min(240,Math.round(v)));
  $('mt-g').textContent=bpm;$('mt-r').value=bpm;$('mt-d').textContent=TEMPI.find(t=>bpm<t[0])[1]+', battiti al minuto';
  $('mt-w').setAttribute('transform',`translate(0 ${34+(bpm-30)/210*116})`);
  ricorda('bpm',bpm);
}
function mostraMisura(){$('mt-b').innerHTML='<li></li>'.repeat(misura)}
function clic(t,forte){
  const o=audio.createOscillator(),g=audio.createGain();
  o.frequency.value=forte?1760:1100;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(forte?.9:.55,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.055);
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.07);
}
function programma(){
  const fino=audio.currentTime+(document.hidden?1.6:.12);
  if(prossimo<audio.currentTime-.2)prossimo=audio.currentTime+.05;
  while(prossimo<fino){const n=conta%misura;clic(prossimo,misura>1&&n===0);coda.push({t:prossimo,n,d:conta%2?1:-1,l:60/bpm});prossimo+=60/bpm;conta++}
}
function anima(){
  raf=requestAnimationFrame(anima);
  const ora=audio.currentTime-(audio.outputLatency||0);
  while(coda.length>1&&coda[1].t<=ora)coda.shift();
  const c=coda[0];if(!c||c.t>ora)return;
  if(!fermo.matches)$('mt-p').setAttribute('transform',`rotate(${c.d*24*Math.sin(Math.PI*Math.min(1,(ora-c.t)/c.l))} 0 200)`);
  [...$('mt-b').children].forEach((x,i)=>x.classList.toggle('ora',i===c.n));
}
async function avviaMetronomo(){
  const A=window.AudioContext||window.webkitAudioContext;
  if(!A){$('mt-e').textContent='Questo browser non può riprodurre il suono del metronomo.';return}
  audio||=new A();$('mt-a').textContent='Ferma';
  timer=-1;
  try{await audio.resume()}catch{}
  if(timer!==-1)return;
  conta=0;coda=[];prossimo=audio.currentTime+.08;programma();timer=setInterval(programma,25);anima();sveglio(true);
}
function fermaMetronomo(){
  if(!timer)return;
  clearInterval(timer);timer=0;cancelAnimationFrame(raf);coda=[];sveglio(false);audio.suspend();
  $('mt-a').textContent='Avvia';$('mt-p').removeAttribute('transform');[...$('mt-b').children].forEach(x=>x.classList.remove('ora'));
}
$('mt-a').onclick=()=>timer?fermaMetronomo():avviaMetronomo();
$('mt-m').onclick=()=>mostraBpm(bpm-1);$('mt-x').onclick=()=>mostraBpm(bpm+1);
$('mt-r').oninput=e=>mostraBpm(+e.target.value);
$('mt-s').onchange=e=>{misura=+e.target.value;conta=0;mostraMisura()};
$('mt-t').onclick=e=>{
  const t=e.timeStamp;if(colpi.length&&t-colpi.at(-1)>2200)colpi=[];
  colpi.push(t);colpi=colpi.slice(-6);
  if(colpi.length>=3)mostraBpm(60000*(colpi.length-1)/(t-colpi[0]));
};
addEventListener('keydown',e=>{
  if(vista!=='metronomo'||e.key!==' '||e.repeat||e.target.closest('button,select,input:not([type=range]),a'))return;
  e.preventDefault();$('mt-a').click();
});
mostraBpm(ricorda('bpm')||90);mostraMisura();

/* pagine */
function mostra(){
  const h=location.hash.slice(1);vista=VISTE.includes(h)?h:'menu';
  spegniSensori();fermaGps();fermaMetronomo();sveglio(false);
  document.body.dataset.v=vista;
  for(const v of VISTE)$('v-'+v).hidden=v!==vista;
  document.querySelectorAll('nav a').forEach(a=>a.getAttribute('href')==='#'+vista?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  document.title=(vista==='menu'?'Strumenti':vista[0].toUpperCase()+vista.slice(1))+' di Spidar';
  if(vista==='bussola')apriBussola();
  if(vista==='livella')apriLivella();
  if(vista==='altimetro')apriAltimetro();
  scrollTo(0,0);
}
addEventListener('hashchange',mostra);mostra();
