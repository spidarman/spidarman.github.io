'use strict';
/* accordatore, diapason e fonometro */
const NOTE=['Do','Do♯','Re','Re♯','Mi','Fa','Fa♯','Sol','Sol♯','La','La♯','Si'];
const nuovoAudio=()=>{const A=window.AudioContext||window.webkitAudioContext;return A?new A():null};

/* microfono, condiviso da accordatore e fonometro: il suono si analizza qui e non esce dal dispositivo */
let micro=null,giroMicro=0;
function chiudiMicro(){
  giroMicro++;
  if(micro){cancelAnimationFrame(micro.raf);micro.flusso.getTracks().forEach(t=>t.stop());micro.ctx.close();micro=null}
  $('ac-a').textContent='Attiva il microfono';$('fo-a').textContent='Attiva il microfono';
}
async function apriMicro(pre,campioni,usa){
  const m=$(pre+'-m');chiudiMicro();const mio=giroMicro;
  if(!navigator.mediaDevices?.getUserMedia){m.textContent='Questo browser non dà accesso al microfono.';return}
  m.textContent='Consenti l\'uso del microfono…';
  const ctx=nuovoAudio();
  let flusso;
  try{flusso=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
  catch(e){
    ctx?.close();if(mio!==giroMicro)return;
    m.textContent=e.name==='NotFoundError'?'Non trovo un microfono su questo dispositivo.':'Non ho il permesso di usare il microfono. Consentilo nelle impostazioni del browser e riprova.';return
  }
  if(mio!==giroMicro){flusso.getTracks().forEach(t=>t.stop());ctx.close();return}
  try{await ctx.resume()}catch{}
  if(mio!==giroMicro){flusso.getTracks().forEach(t=>t.stop());ctx.close();return}
  const an=ctx.createAnalyser();an.fftSize=campioni;an.smoothingTimeConstant=0;
  ctx.createMediaStreamSource(flusso).connect(an);
  micro={ctx,flusso,an,raf:0};m.textContent='';$(pre+'-a').textContent='Ferma';sveglio(true);
  let prima=0;
  const giro=t=>{if(!micro)return;micro.raf=requestAnimationFrame(giro);if(t-prima<60)return;prima=t;usa(an,ctx.sampleRate)};
  micro.raf=requestAnimationFrame(giro);
}
CHIUDI.push(chiudiMicro);

/* accordatore: frequenza fondamentale con il metodo YIN (autocorrelazione normalizzata) */
function frequenza(x,sr){
  const W=x.length>>1,max=Math.min(W-1,Math.floor(sr/38)),min=Math.floor(sr/1600);
  let e=0;for(let i=0;i<x.length;i++)e+=x[i]*x[i];
  if(Math.sqrt(e/x.length)<.003)return null;
  const d=new Float32Array(max+2);let somma=0;d[0]=1;
  for(let k=1;k<=max+1;k++){let s=0;for(let i=0;i<W;i++){const v=x[i]-x[i+k];s+=v*v}somma+=s;d[k]=somma?s*k/somma:1}
  for(let k=Math.max(2,min);k<=max;k++)if(d[k]<.15){
    while(k<max&&d[k+1]<d[k])k++;
    const a=d[k-1],b=d[k],c=d[k+1],q=a-2*b+c;
    return sr/(k+(q?(a-c)/(2*q):0));
  }
  return null;
}
{
  let h='<path d="M-130 0A130 130 0 0 1 130 0" fill="#fff"/>';
  for(let c=-50;c<=50;c+=5){const g=c%25===0;h+=`<path d="M0 -${g?100:112}V-122" transform="rotate(${c*1.6})" stroke="#1a1240" stroke-width="${c===0?6:g?4:2}"/>`}
  $('ac-q').innerHTML=h+'<text x="-88" y="-16" text-anchor="middle" font-size="34" font-weight="700" fill="#1a1240">♭</text><text x="88" y="-16" text-anchor="middle" font-size="34" font-weight="700" fill="#1a1240">♯</text>';
}
let letture=[],muto=0;
const laRif=()=>{const v=leggi($('ac-r').value);return v>=400&&v<=480?v:440};
function usaAccordatore(an,sr){
  const x=new Float32Array(an.fftSize);an.getFloatTimeDomainData(x);
  const f=frequenza(x,sr);
  if(!f){if(++muto>20){letture=[];$('ac-d').textContent='Suona una nota vicino al telefono'}return}
  muto=0;
  if(letture.length&&Math.abs(1200*Math.log2(f/letture.at(-1)))>80)letture=[];
  letture.push(f);letture=letture.slice(-5);
  const m=[...letture].sort((a,b)=>a-b)[letture.length>>1];
  const s=69+12*Math.log2(m/laRif()),n=Math.round(s),c=(s-n)*100;
  $('ac-g').textContent=NOTE[(n%12+12)%12];
  $('ac-l').setAttribute('transform',`rotate(${c*1.6})`);
  const ok=Math.abs(c)<=3;$('ac-l').setAttribute('fill',ok?'#0b7a75':'#c2185b');
  $('ac-d').textContent=(ok?'Intonata':c<0?`Calante di ${num(-c)} centesimi: tendi la corda`:`Crescente di ${num(c)} centesimi: allenta la corda`)+` · ${num(m,1)} Hz`;
}
$('ac-a').onclick=()=>micro?(chiudiMicro(),sveglio(false)):apriMicro('ac',4096,usaAccordatore);
APRI.accordatore=()=>{letture=[];$('ac-g').textContent='';$('ac-d').textContent='';$('ac-m').textContent='';$('ac-l').removeAttribute('transform');$('ac-l').setAttribute('fill','#c2185b')};

/* diapason */
let suono=null,hz=440;
function mostraHz(v){
  hz=v;$('di-g').textContent=num(v,v%1?1:0)+' Hz';$('di-h').value=num(v,v%1?1:0).replace(/\./g,'');
  document.querySelectorAll('#di-s button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.h===v));
  if(suono)suono.o.forEach((o,i)=>o.frequency.setTargetAtTime(v*(i+1),suono.ctx.currentTime,.01));
}
function fermaDiapason(){
  if(!suono)return;
  const{ctx,g}=suono;suono=null;g.gain.setTargetAtTime(0,ctx.currentTime,.04);setTimeout(()=>ctx.close(),300);
  $('di-a').textContent='Suona';$('di-f').classList.remove('vibra');sveglio(false);
}
$('di-a').onclick=()=>{
  if(suono)return fermaDiapason();
  const ctx=nuovoAudio();if(!ctx){$('di-m').textContent='Questo browser non può riprodurre il suono.';return}
  const g=ctx.createGain();g.gain.value=0;g.gain.setTargetAtTime(.5,ctx.currentTime,.02);g.connect(ctx.destination);
  const o=[1,.08].map((v,i)=>{const o=ctx.createOscillator(),k=ctx.createGain();o.frequency.value=hz*(i+1);k.gain.value=v;o.connect(k).connect(g);o.start();return o});
  suono={ctx,g,o};ctx.resume();$('di-a').textContent='Ferma';$('di-f').classList.add('vibra');sveglio(true);
};
document.querySelectorAll('#di-s button').forEach(b=>b.onclick=()=>{$('di-m').textContent='';mostraHz(+b.dataset.h)});
$('di-fo').onsubmit=e=>{e.preventDefault();const v=leggi($('di-h').value);if(!(v>=100&&v<=2000)){$('di-m').textContent='Scrivi una frequenza tra 100 e 2000 Hz.';return}$('di-m').textContent='';mostraHz(Math.round(v*10)/10)};
CHIUDI.push(fermaDiapason);
APRI.diapason=()=>{mostraHz(hz);$('di-m').textContent=''};

/* fonometro: spettro pesato A, come i fonometri veri. Il valore di partenza segue la sensibilità
   che Android chiede ai microfoni: 90 dB danno un valore efficace di 2500 su 32768, cioè -22,35 dB */
const BASE=112.35,ESEMPI=[[25,'Silenzio quasi totale'],[45,'Come un sussurro o una stanza tranquilla'],[65,'Come una normale conversazione'],[78,'Come una lavatrice o una lavastoviglie'],[90,'Come il traffico in città'],[102,'Come una motocicletta'],[999,'Come un concerto: proteggi le orecchie']];
const pesoA=f=>{const q=f*f,r=148693636*q*q/((q+424.36)*Math.sqrt((q+11599.29)*(q+544496.41))*(q+148693636));return r*r*1.5849};
let taraF=ricorda('fonometro')||0,fono=null;
function livelloA(spettro,sr,n){
  let s=0;for(let i=1;i<spettro.length;i++)if(spettro[i]>-200)s+=Math.pow(10,spettro[i]/10)*pesoA(i*sr/n);
  return 10*Math.log10(2*s/.3046+1e-12);
}
function usaFonometro(an,sr){
  const x=new Float32Array(an.frequencyBinCount);an.getFloatFrequencyData(x);
  const v=livelloA(x,sr,an.fftSize);if(v<-115)return;
  const f=fono;f.v=f.v===null?v:v>f.v?f.v+(v-f.v)*.6:f.v+(v-f.v)*.2;
  f.s+=Math.pow(10,v/10);f.n++;f.max=Math.max(f.max,v);f.min=Math.min(f.min,v);
  f.graf.push(f.v);if(f.graf.length>160)f.graf.shift();
  mostraFono();
}
function mostraFono(){
  const f=fono;if(!f||f.v===null)return;const k=BASE+taraF,d=f.v+k,lim=x=>Math.max(20,Math.min(120,x));
  $('fo-g').textContent=num(Math.round(Math.max(0,d)))+' dB';$('fo-d').textContent=ESEMPI.find(e=>d<e[0])[1];
  $('fo-l').setAttribute('transform',`rotate(${(lim(d)-70)*1.8})`);
  $('fo-v').textContent=`Minimo ${num(Math.round(f.min+k))} · medio ${num(Math.round(10*Math.log10(f.s/f.n)+k))} · massimo ${num(Math.round(f.max+k))}`;
  $('fo-c').setAttribute('points',f.graf.map((y,i)=>`${i*2-160},${60-(lim(y+k)-20)*.55}`).join(' '));
}
{
  let h='<path d="M-140 0A140 140 0 0 1 140 0" fill="#1a1240"/>';
  for(let v=20;v<=120;v+=5){const g=v%20===0;h+=`<path d="M0 -${g?116:122}V-131" transform="rotate(${(v-70)*1.8})" stroke="${v>=85?'#ff8a3d':'#fff'}" stroke-width="${g?4:2}"/>`;
    if(g){const a=(v-70)*1.8*RAD;h+=`<text x="${Math.sin(a)*98}" y="${-Math.cos(a)*98+(Math.abs(v-70)>45?-2:6)}" text-anchor="middle" font-size="17" font-weight="700" fill="#fff">${v}</text>`}}
  $('fo-q').innerHTML=h;
}
const azzeraFono=()=>{fono={v:null,s:0,n:0,max:-999,min:999,graf:[]};$('fo-g').textContent='';$('fo-d').textContent='';$('fo-v').textContent='';$('fo-c').setAttribute('points','');$('fo-l').setAttribute('transform','rotate(-90)')};
$('fo-a').onclick=()=>micro?(chiudiMicro(),sveglio(false)):(azzeraFono(),apriMicro('fo',4096,usaFonometro));
$('fo-t').oninput=e=>{taraF=+e.target.value;ricorda('fonometro',taraF||null);$('fo-tv').textContent=(taraF>0?'+':'')+num(taraF)+' dB';mostraFono()};
APRI.fonometro=()=>{azzeraFono();$('fo-m').textContent='';$('fo-t').value=taraF;$('fo-tv').textContent=(taraF>0?'+':'')+num(taraF)+' dB'};
