'use strict';
/* sismografo, regolo calcolatore, meridiana, tempi di cammino e macchina cifrante */

/* sismografo: toglie la gravità con un filtro lento e disegna quello che resta */
let sisma=null,sensib=.5;
function usaSismografo(e){
  const a=e.accelerationIncludingGravity;if(!a||a.x==null)return false;
  const s=sisma;if(s.fermo)return true;
  const v=[a.x,a.y,a.z];s.base=s.base?s.base.map((b,i)=>b+(v[i]-b)*.04):v;
  const d=v.map((x,i)=>x-s.base[i]);if(++s.n<30)return true;
  s.tr.push(d);if(s.tr.length>600)s.tr.shift();
  const m=Math.hypot(...d);s.picco=Math.max(s.picco,m);s.ora=Math.max(m,s.ora*.96);
  return true;
}
function disegnaSisma(){
  if(!sisma)return;sisma.raf=requestAnimationFrame(disegnaSisma);
  const c=$('si-c'),w=c.clientWidth,h=c.clientHeight,k=Math.min(2,devicePixelRatio||1);if(!w)return;
  if(c.width!==Math.round(w*k)){c.width=Math.round(w*k);c.height=Math.round(h*k)}
  const g=c.getContext('2d');g.setTransform(k,0,0,k,0,0);g.fillStyle='#fff';g.fillRect(0,0,w,h);
  g.strokeStyle='#d9d3ee';g.lineWidth=1;g.beginPath();for(let x=w;x>0;x-=w/10){g.moveTo(x,0);g.lineTo(x,h)}g.stroke();
  ['#5a2be0','#c2185b','#0b7a75'].forEach((col,j)=>{
    const y0=h*(j+.5)/3,A=h/6-3;g.strokeStyle=col;g.lineWidth=2;g.lineJoin='round';g.beginPath();g.moveTo(0,y0);
    const t=sisma.tr,px=w/600;t.forEach((d,i)=>g.lineTo(w-(t.length-1-i)*px,y0-Math.max(-1,Math.min(1,d[j]/sensib))*A));
    if(!t.length)g.lineTo(w,y0);g.stroke();
  });
  if(sisma.n>=30){$('si-g').textContent=num(sisma.ora,2)+' m/s²';$('si-d').textContent=`Scossa più forte: ${num(sisma.picco,2)} m/s², il ${num(sisma.picco/9.80665*100,1)}% della gravità`}
}
function azzeraSisma(){Object.assign(sisma,{base:null,n:0,tr:[],picco:0,ora:0,fermo:false});$('si-g').textContent='';$('si-d').textContent='';$('si-f').textContent='Ferma'}
APRI.sismografo=()=>{
  sisma={raf:0};azzeraSisma();disegnaSisma();
  preparaSensori('si',usaSismografo,'Questo dispositivo non ha un sensore di movimento, o il browser non lo rende disponibile. Apri questa pagina dal telefono.',['devicemotion'],window.DeviceMotionEvent);
};
CHIUDI.push(()=>{if(sisma)cancelAnimationFrame(sisma.raf);sisma=null});
$('si-f').onclick=()=>{sisma.fermo=!sisma.fermo;$('si-f').textContent=sisma.fermo?'Riprendi':'Ferma'};
$('si-z').onclick=azzeraSisma;
$('si-s').onchange=e=>{sensib=+e.target.value};

/* regolo: posizioni in decadi, 0 = l'1 della scala D, 1 = il suo 10 */
let scorr=0,curs=0,larg=0;
const RM=20;
function tacche(L,x0,verso,y,colore,fine=true){
  let h='';const lin=(v,lun)=>{const x=x0+Math.log10(v)*L;h+=`<path d="M${x.toFixed(2)} ${y}v${(verso*lun).toFixed(1)}"/>`};
  const testo=(v,t,g)=>{h+=`<text x="${(x0+Math.log10(v)*L).toFixed(2)}" y="${y+verso*(g?27:22)+(verso>0?8:2)}" text-anchor="middle" stroke="none" fill="${colore}" font-size="${g?17:11}" font-weight="${g?800:700}">${t}</text>`};
  for(let n=1;n<10;n++){
    lin(n,18);if(L>280||[1,2,3,5].includes(n))testo(n,n,true);
    const largo=(Math.log10(n+1)-Math.log10(n))*L,div=[50,20,10,5,2].find(d=>(Math.log10(n+1)-Math.log10(n+1-1/d))*L>=3.4)||1;
    for(let i=1;i<div;i++){const f=i/div;lin(n+f,f===.5?14:Number.isInteger(+(f*10).toFixed(6))?11:7);}
    if(n===1&&largo>230)for(let i=1;i<10;i++)testo(1+i/10,'1,'+i);
    else if(n<4&&largo>110)testo(n+.5,n+',5');
  }
  lin(10,18);if(fine)testo(10,10,true);return h;
}
function montaRegolo(){
  const s=$('re-s'),w=Math.max(300,Math.round(s.parentNode.clientWidth));if(w===larg)return;larg=w;
  const L=w-2*RM;s.setAttribute('viewBox',`0 0 ${w} 216`);s.style.height='216px';
  let a='';for(const d of[0,1]){a+=`<g stroke="#1a1240" stroke-width="1.3">${tacche(L/2,RM+d*L/2,-1,64,'#1a1240',d===1)}</g>`}
  $('re-corpo').innerHTML=`<rect width="${w}" height="216" rx="14" fill="#ffc933"/><rect y="14" width="${w}" height="188" fill="#fff"/>${a}<g stroke="#1a1240" stroke-width="1.3">${tacche(L,RM,1,132,'#1a1240')}</g><g font-size="13" font-weight="800" fill="#c2185b"><text x="4" y="62">A</text><text x="4" y="146">D</text></g>`;
  $('re-slitta').innerHTML=`<rect x="-6" y="66" width="${w+12}" height="64" fill="#ece6ff" stroke="#5a2be0" stroke-width="2"/><g stroke="#1a1240" stroke-width="1.3">${tacche(L,RM,-1,130,'#1a1240')}</g><text x="4" y="126" font-size="13" font-weight="800" fill="#c2185b">C</text>`;
  $('re-curs').innerHTML='<rect x="-22" y="6" width="44" height="204" rx="8" fill="#5cc8ff" fill-opacity=".28" stroke="#1a1240" stroke-width="2"/><path d="M0 8V208" stroke="#c2185b" stroke-width="2"/>';
  muoviRegolo();
}
const cifre=v=>num(v,v<10?2:1);
function muoviRegolo(){
  const L=larg-2*RM;scorr=Math.max(-1,Math.min(1,scorr));curs=Math.max(0,Math.min(1,curs));
  $('re-slitta').setAttribute('transform',`translate(${scorr*L} 0)`);$('re-curs').setAttribute('transform',`translate(${RM+curs*L} 0)`);
  const D=10**curs,c=curs-scorr,C=c>=-1e-9&&c<=1+1e-9?10**c:null;
  $('re-g').textContent=`D ${cifre(D)}`+(C?` · C ${cifre(C)}`:'');
  const k=scorr>=0?10**scorr:10**(scorr+1);
  $('re-d').textContent=C?(scorr>=0?`${cifre(k)} × ${cifre(C)} ≈ ${cifre(D)}`:`${cifre(k)} × ${cifre(C)} ≈ ${num(D*10,1)}`)+` · ${cifre(D)}² ≈ ${cifre(D*D)}`:`${cifre(D)}² ≈ ${cifre(D*D)}`;
  $('re-slitta').setAttribute('aria-valuenow',scorr.toFixed(3));$('re-slitta').setAttribute('aria-valuetext',`1 della scala C su ${cifre(k)}`);
  $('re-curs').setAttribute('aria-valuenow',curs.toFixed(3));$('re-curs').setAttribute('aria-valuetext',`${cifre(D)} sulla scala D`);
}
for(const [id,get,set] of [['re-slitta',()=>scorr,v=>scorr=v],['re-curs',()=>curs,v=>curs=v]]){
  const g=$(id);let da=null;
  g.addEventListener('pointerdown',e=>{da={x:e.clientX,v:get()};g.setPointerCapture(e.pointerId);e.preventDefault();g.focus({preventScroll:true})});
  g.addEventListener('pointermove',e=>{if(!da)return;set(da.v+(e.clientX-da.x)/(larg-2*RM));muoviRegolo()});
  for(const t of['pointerup','pointercancel'])g.addEventListener(t,()=>da=null);
  g.addEventListener('keydown',e=>{const p={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];if(!p)return;e.preventDefault();set(get()+p*(e.shiftKey?.02:.002));muoviRegolo()});
}
/* esempi: dove mettere l'1 della scala C e dove il cursore, letti sulla scala D */
document.querySelectorAll('#re-e button').forEach(b=>b.onclick=()=>{scorr=Math.log10(+b.dataset.s);curs=Math.log10(+b.dataset.c);muoviRegolo();$('re-m').textContent=b.dataset.t});
APRI.regolo=()=>{larg=0;$('re-m').textContent='';montaRegolo()};
addEventListener('resize',()=>{if(vista==='regolo')montaRegolo()});

/* meridiana: posizione del sole con le formule approssimate dello U.S. Naval Observatory */
const LUOGHI=[['Roma',41.9,12.5],['Milano',45.46,9.19],['Torino',45.07,7.69],['Venezia',45.44,12.33],['Bologna',44.49,11.34],['Firenze',43.77,11.25],['Perugia',43.11,12.39],['Pescara',42.46,14.21],['Napoli',40.85,14.27],['Bari',41.12,16.87],['Potenza',40.64,15.8],['Reggio Calabria',38.11,15.65],['Palermo',38.12,13.36],['Catania',37.5,15.09],['Cagliari',39.22,9.12],['Santiago de Compostela',42.88,-8.54,'Europe/Madrid']];
let luogo=null,batte=0;
const giro=(x,m)=>((x%m)+m)%m;
function sole(ms){
  const D=ms/864e5+2440587.5-2451545,g=(357.529+.98560028*D)*RAD,q=giro(280.459+.98564736*D,360);
  const l=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,e=(23.439-.00000036*D)*RAD;
  const ar=giro(Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l))/RAD,360);
  return{dec:Math.asin(Math.sin(e)*Math.sin(l)),eq:(giro(q-ar+180,360)-180)*4};
}
/* minuti di ora solare vera al meridiano locale, da 0 a 1440 */
const oraVera=(ms,lon)=>giro(ms/6e4+4*lon+sole(ms).eq,1440);
/* mezzogiorno, alba e tramonto del giorno solare che contiene l'istante dato */
function giornata(ms,lat,lon){
  let noon=ms-(oraVera(ms,lon)-720)*6e4;for(let i=0;i<2;i++)noon-=(oraVera(noon,lon)-720)*6e4;
  const f=lat*RAD,evento=v=>{let t=noon;for(let i=0;i<4;i++){const d=sole(t).dec,c=(Math.cos(90.833*RAD)-Math.sin(f)*Math.sin(d))/(Math.cos(f)*Math.cos(d));if(c>1)return'notte';if(c<-1)return'giorno';t=noon+v*Math.acos(c)/RAD*4*6e4}return t};
  return{noon,alba:evento(-1),tramonto:evento(1)};
}
function altezza(ms,lat,lon){const f=lat*RAD,d=sole(ms).dec,H=(oraVera(ms,lon)/4-180)*RAD;return Math.asin(Math.sin(f)*Math.sin(d)+Math.cos(f)*Math.cos(d)*Math.cos(H))/RAD}
/* angolo dell'ombra dalla linea del mezzogiorno, su una meridiana orizzontale con lo stilo parallelo all'asse terrestre */
const ombra=(H,lat)=>Math.atan2(Math.sin(Math.abs(lat)*RAD)*Math.sin(H*RAD),Math.cos(H*RAD))/RAD*(lat<0?-1:1);
const orol=(min)=>{const m=giro(Math.round(min),1440);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
function mostraMeridiana(){
  const{lat,lon,tz,nome}=luogo,t=Date.now(),v=oraVera(t,lon),g=giornata(t,lat,lon),alt=altezza(t,lat,lon);
  const ora=x=>new Intl.DateTimeFormat('it-IT',{hour:'2-digit',minute:'2-digit',timeZone:tz}).format(x);
  let h='';for(let i=5;i<=19;i++){const a=ombra((i-12)*15,lat),r=a*RAD;h+=`<path d="M0 -40V-${i%3?122:126}" transform="rotate(${a})" stroke="#1a1240" stroke-width="${i%3?1.5:3}"/><text x="${Math.sin(r)*137}" y="${-Math.cos(r)*137+5}" text-anchor="middle" font-size="14" font-weight="800" fill="#1a1240">${i}</text>`}
  $('me-o').innerHTML=h;
  const su=alt>0;$('me-l').setAttribute('transform',`rotate(${ombra(v/4-180,lat)})`);$('me-l').setAttribute('opacity',su?1:0);
  $('me-g').textContent=orol(v);
  $('me-d').textContent=`Ora solare ${nome}`+(su?`, con il sole a ${num(Math.max(0,Math.round(alt)))}° sull'orizzonte`:': il sole è sotto l\'orizzonte');
  const righe=[['Ora dell\'orologio',ora(t)]];
  if(g.alba==='notte')righe.push(['Oggi','Il sole non sorge']);else if(g.alba==='giorno')righe.push(['Oggi','Il sole non tramonta']);
  else{const min=Math.round((g.tramonto-g.alba)/6e4);righe.push(['Alba',ora(g.alba)],['Tramonto',ora(g.tramonto)],['Durata del giorno',`${Math.floor(min/60)} h ${min%60} min`])}
  righe.splice(g.alba>0?2:1,0,['Mezzogiorno solare',ora(g.noon)]);
  $('me-t').innerHTML=righe.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}
$('me-s').innerHTML=LUOGHI.map((l,i)=>`<option value="${i}">${l[0]}</option>`).join('')+'<option value="qui" hidden>La mia posizione</option>';
const scegliLuogo=i=>{const l=LUOGHI[i];luogo={nome:'a '+l[0],lat:l[1],lon:l[2],tz:l[3]||'Europe/Rome'}};
$('me-s').onchange=e=>{$('me-m').textContent='';if(e.target.value==='qui')return;scegliLuogo(+e.target.value);ricorda('luogo',+e.target.value);mostraMeridiana()};
$('me-a').onclick=()=>{
  const m=$('me-m');if(!navigator.geolocation){m.textContent='Questo browser non dà accesso alla posizione. Scegli una città.';return}
  m.textContent='Cerco la posizione…';
  navigator.geolocation.getCurrentPosition(p=>{luogo={nome:'dove sei tu',lat:p.coords.latitude,lon:p.coords.longitude};$('me-s').value='qui';m.textContent='';if(vista==='meridiana')mostraMeridiana()},
    e=>{m.textContent=e.code===1?'Non ho il permesso di usare la posizione. Scegli la città più vicina.':'Non trovo la posizione. Scegli la città più vicina.'},{timeout:15000,maximumAge:6e5});
};
APRI.meridiana=()=>{$('me-m').textContent='';if(!luogo){const i=ricorda('luogo');scegliLuogo(LUOGHI[i]?i:0);$('me-s').value=LUOGHI[i]?i:0}mostraMeridiana();batte=setInterval(mostraMeridiana,10000)};
CHIUDI.push(()=>clearInterval(batte));

/* tempi di cammino: regola di swisstopo, spesa di energia dalla curva di Minetti e colleghi (2002) */
const costo=i=>280.5*i**5-58.7*i**4-76.8*i**3+51.9*i**2+19.6*i+2.5;
function minutiCammino(km,su,giu,v){return 15*(km+su/100+giu/200)*4/v}
function kcalCammino(km,su,giu,kg){
  const m=km*1000,tot=su+giu;if(!tot)return kg*m*costo(0)/4184;
  const i=Math.min(.45,tot/m),d=m*su/tot;return kg*(d*costo(i)+(m-d)*costo(-i))/4184;
}
const durata=m=>{m=Math.round(m);const h=Math.floor(m/60),r=m%60;return h?`${h} h${r?` ${r} min`:''}`:`${r} min`};
const CAMPI={km:[.1,100,'la distanza, fino a 100 km'],su:[0,5000,'la salita, da 0 a 5000 metri'],giu:[0,5000,'la discesa, da 0 a 5000 metri'],kg:[20,250,'il tuo peso con lo zaino, da 20 a 250 kg']};
function calcolaCammino(){
  const v={},m=$('ca-m');for(const k in CAMPI){const[a,b,t]=CAMPI[k];v[k]=leggi($('ca-'+k).value);if(!(v[k]>=a&&v[k]<=b)){m.textContent=`Controlla ${t}.`;return}}
  if(v.su+v.giu>v.km*600){m.textContent='Il dislivello è troppo per questa distanza: controlla i numeri.';return}
  m.textContent='';ricorda('cammino',v);
  const cam=minutiCammino(v.km,v.su,v.giu,+$('ca-v').value),pausa=cam/60*$('ca-p').value,tot=cam+pausa;
  $('ca-g').textContent=durata(tot);
  const[h,mi]=($('ca-o').value||'07:00').split(':').map(Number),fine=h*60+mi+tot;
  $('ca-d').textContent=`Parti alle ${orol(h*60+mi)}, arrivi verso le ${orol(fine)}${fine>=1440?' del giorno dopo':''}`;
  $('ca-t').innerHTML=[['In cammino',durata(cam)],['Pause',durata(pausa)],['Energia, circa',num(Math.round(kcalCammino(v.km,v.su,v.giu,v.kg)/10)*10)+' kcal']].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}
$('ca-f').onsubmit=e=>{e.preventDefault();calcolaCammino()};
$('ca-f').onchange=calcolaCammino;
APRI.cammino=()=>{const v=ricorda('cammino');if(v)for(const k in CAMPI)if(v[k]!=null)$('ca-'+k).value=num(v[k],v[k]%1?1:0).replace(/\./g,'');calcolaCammino()};

/* macchina cifrante */
const ALFA='ABCDEFGHIJKLMNOPQRSTUVWXYZ',FREQ={A:11.7,B:.9,C:4.5,D:3.7,E:11.8,F:1,G:1.6,H:1.5,I:11.3,J:0,K:0,L:6.5,M:2.5,N:6.9,O:9.8,P:3.1,Q:.5,R:6.4,S:5,T:5.6,U:3,V:2.1,W:0,X:0,Y:0,Z:.5};
let chiave=3,cifra=true;
const pulisci=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const sposta=(t,k)=>pulisci(t).replace(/[a-z]/gi,c=>{const b=c<='Z'?65:97;return String.fromCharCode((c.charCodeAt(0)-b+k+26)%26+b)});
function trovaChiave(t){
  const L=pulisci(t).toUpperCase().replace(/[^A-Z]/g,'');if(L.length<4)return null;
  let m=[-1e9,0];for(let k=0;k<26;k++){let s=0;for(const c of L)s+=Math.log(Math.max(.02,FREQ[ALFA[(c.charCodeAt(0)-65-k+26)%26]]));if(s>m[0])m=[s,k]}
  return m[1];
}
{
  const anello=(r,s,col)=>[...ALFA].map((c,i)=>`<text transform="rotate(${i*360/26}) translate(0 -${r})" text-anchor="middle" font-size="${s}" font-weight="800" fill="${col}">${c}</text>`).join('');
  $('ci-e').innerHTML='<circle r="150" fill="#ffc933"/>'+anello(125,20,'#1a1240');
  $('ci-i').innerHTML='<circle r="112" fill="#fff"/>'+anello(88,18,'#5a2be0');
}
function mostraCifra(){
  $('ci-g').textContent=`A → ${ALFA[chiave]}`;$('ci-r').value=chiave;$('ci-d').textContent=`Chiave ${chiave}${chiave===3?', quella di Cesare':chiave===1?', quella di Augusto':chiave===0?': il messaggio resta com\'è':''}`;
  $('ci-i').setAttribute('transform',`rotate(${-chiave*360/26})`);
  $('ci-c').setAttribute('aria-pressed',cifra);$('ci-x').setAttribute('aria-pressed',!cifra);
  $('ci-tl').textContent=cifra?'Messaggio da nascondere':'Messaggio cifrato da leggere';$('ci-t').hidden=cifra;
  $('ci-o').textContent=sposta($('ci-in').value,cifra?chiave:-chiave)||'…';
}
$('ci-r').oninput=e=>{chiave=+e.target.value;$('ci-m').textContent='';mostraCifra()};
$('ci-in').oninput=()=>{$('ci-m').textContent='';mostraCifra()};
$('ci-c').onclick=()=>{cifra=true;$('ci-m').textContent='';mostraCifra()};
$('ci-x').onclick=()=>{cifra=false;$('ci-m').textContent='';mostraCifra()};
$('ci-t').onclick=()=>{const k=trovaChiave($('ci-in').value);if(k===null){$('ci-m').textContent='Il messaggio è troppo corto per indovinare la chiave.';return}chiave=k;mostraCifra();$('ci-m').textContent=`La chiave più probabile è ${k}. Se il testo non ha senso, prova a mano con il cursore.`};
$('ci-k').onclick=async()=>{try{await navigator.clipboard.writeText(sposta($('ci-in').value,cifra?chiave:-chiave));$('ci-m').textContent='Copiato.'}catch{$('ci-m').textContent='Non riesco a copiare: seleziona il testo a mano.'}};
APRI.cifra=()=>{$('ci-m').textContent='';mostraCifra()};
