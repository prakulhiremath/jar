import {AM,ELNAME,parseFormula,molarMass,pHOpen,pHClosed,phosphateAlpha3,calciumPhosphateIAP,
        meanIrradiance,attenuation,selfTest,SEAWATER} from './chem.js';
import {COMPOUNDS} from '../data/compounds.js';
import {MEDIA} from '../data/media.js';
import {SPECIES,PHYLA} from '../data/species.js';
{
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const LIB=COMPOUNDS.map(c=>({...c,M:molarMass(c.f)}));
const findC=q=>{q=q.trim().toLowerCase();
 return LIB.find(c=>c.n.toLowerCase()===q)||LIB.find(c=>c.f.toLowerCase()===q)||LIB.find(c=>c.n.toLowerCase().startsWith(q))};
const PCO2={air:4.0e-4,co2:0.05,flue:0.12,none:0};
const g=id=>parseFloat($(id).value)||0;
let rows=[],curMed='BG-11',base='di',curSp=0;

const gl=r=>r.u==='g/L'?r.a:r.u==='mg/L'?r.a/1000:(r.M?(r.u==='mM'?r.a*r.M/1000:r.a*r.M/1e6):null);

// ---- the model ------------------------------------------------------------
function model(){
 const sea=base==='seawater';
 const el={},mg={};let tds=0,alk=0,dic=0,unknown=0;
 for(const r of rows){
  const x=gl(r);if(x==null){unknown++;continue}
  tds+=x;if(!r.M)continue;
  const mol=x/r.M,e=parseFormula(r.f);
  for(const k in e)if(AM[k])el[k]=(el[k]||0)+mol*e[k];
  if(r.carbEq)alk+=mol*r.carbEq;
  if(r.dic)dic+=mol*r.dic}
 if(sea){tds+=SEAWATER.salinity;alk+=SEAWATER.alk;dic+=SEAWATER.dic;
  for(const k in SEAWATER.mg)el[k]=(el[k]||0)+SEAWATER.mg[k]/1000/AM[k]}
 for(const k in el)mg[k]=el[k]*AM[k]*1000;

 const carb=$('carb').value,pco2=PCO2[carb];
 const phSealed=pHClosed(alk,dic,sea);
 const phGas=carb==='none'?null:pHOpen(alk,pco2,sea);
 const manual=$('phmode').value==='manual';
 const ph=manual?g('ph'):(phGas??phSealed??7);

 const k=g('kabs')||0.2,X=g('biom'),L=g('path')/1000,I0=g('ppfd');
 return {el,mg,tds,alk,dic,sea,unknown,ph,phSealed,phGas,manual,
  np:el.P>0?el.N/el.P:null,
  dli:I0*g('pp')*3600/1e6,
  mean:meanIrradiance(I0,k,X,L),a:attenuation(k,X),k,X,L,I0}}

// ---- checks ---------------------------------------------------------------
function checks(m){
 const out=[],sp=SPECIES[curSp].v,T=g('temp'),st=$('ster').value,carb=$('carb').value;
 const add=(lvl,b,s,basis)=>out.push({lvl,b,s,basis});
 if(!rows.length&&!m.sea)return [{lvl:'warn',b:'Nothing in the jar',s:'Load a recipe above, or add a compound.',basis:'—'}];

 // nutrients
 if(!(m.el.N>0))add(sp&&sp.fixesN?'warn':'bad','No nitrogen source',
  sp&&sp.fixesN?'This species fixes nitrogen from the air, so a nitrogen-free medium may be deliberate. Anything else will not grow.':'Nothing will grow. Add a nitrate, ammonium or urea salt.','Element sum');
 if(!(m.el.P>0))add('bad','No phosphorus source','Nothing will grow. Add a phosphate salt.','Element sum');
 if(m.np!=null&&m.np>50)add('info','Phosphorus runs out first',
  `N:P is ${m.np.toFixed(0)}:1 against a cell demand near 16:1, so growth stops on phosphorus well before nitrogen. Several standard media are built this way on purpose.`,'Redfield ratio');
 if(m.np!=null&&m.np<5)add('warn','Nitrogen-limited',
  'Low N:P drives lipid and carotenoid accumulation. Deliberate in an induction phase, a mistake in a growth phase.','Redfield ratio');

 // calcium phosphate, relative to a medium known to stay clear
 if(m.el.Ca>0&&m.el.P>0){
  const ref=refIAP(base),refName=REF[base],now=calciumPhosphateIAP(m.el.Ca,m.el.P,m.ph);
  const ord=ref>0&&now>0?Math.log10(now/ref):0;
  const sepHere=(MEDIA[curMed]?.separate||[]).length>0;
  if(ord>3)add(sepHere?'info':'warn',
   sepHere?'Phosphate is prepared separately for a reason':'Calcium phosphate is likely to come out of solution',
   `At pH ${m.ph.toFixed(2)} the driving force for calcium phosphate is about 10^${ord.toFixed(0)} times that of ${refName}, which stays clear in practice. `+
   (sepHere?`The published ${curMed} protocol handles this by autoclaving the phosphate as a separate stock and combining after cooling.`
           :'Autoclave the phosphate separately and combine after cooling, or expect a white haze and phosphorus leaving solution.'),
   'Ion activity product, no activity coefficients');
  else add('ok','Calcium and phosphate should stay in solution',
   `Driving force at pH ${m.ph.toFixed(2)} is within about 10^${Math.max(0,ord).toFixed(0)} of ${refName}, which is used routinely without a haze.`,'Ion activity product');}

 // iron
 if(m.el.Fe>0){
  const ch=rows.filter(r=>r.g==='chelator').reduce((s,r)=>s+((gl(r)||0)/(r.M||1)),0);
  if(ch<=0)add('warn','Iron is not chelated','Free iron oxidises and drops out within hours. Add EDTA or citrate at roughly equal molar to the iron.','Molar ratio');
  else if(ch<m.el.Fe*0.9)add('warn','Not enough chelator',`Chelator sits at about ${(ch/m.el.Fe).toFixed(2)} times the iron. Below 1:1 some iron is left unprotected.`,'Molar ratio');
  else add('ok','Iron is chelated',`Chelator to iron is about ${(ch/m.el.Fe).toFixed(1)}:1.`,'Molar ratio');}

 // sterilisation
 if(st==='autoclave'&&rows.some(r=>r.g==='vitamin'))
  add('warn','Autoclaving destroys the vitamins','Thiamine, biotin and B12 do not survive it. Species that cannot make their own B12 will stall. Filter-sterilise and add after the medium has cooled.','Rule');
 if(st==='autoclave'&&m.dic>1e-3)
  add('warn','Autoclaving drives off the carbonate','CO₂ is lost and carbonate precipitates with calcium and magnesium, so the pH lands somewhere other than where you set it. Autoclave the carbonate separately or filter it.','Rule');

 // carbon and pH
 if(carb==='air'&&m.X>0.3)
  add('warn','Air alone limits carbon','Ambient air supplies carbon slowly. A culture this dense becomes carbon-limited long before it runs out of nutrients.','Rule');
 if(carb==='flue')
  add('warn','Flue gas is not just CO₂','SOx and NOx acidify beyond what this model shows, and metals carry into the biomass. Condition the gas, and do not route biomass grown on it to food without an assay.','Rule');
 if(m.phGas!=null&&m.phSealed!=null&&Math.abs(m.phGas-m.phSealed)>0.7)
  add('info','The pH moves once gas reaches it',
   `Freshly made and sealed this sits at pH ${m.phSealed.toFixed(2)}. Held at the selected gas it settles near ${m.phGas.toFixed(2)}. Both are real; which one you measure depends on how long it has been breathing.`,
   'Carbonate equilibrium');

 // species
 if(sp){
  if(m.ph<sp.ph[0]||m.ph>sp.ph[1])add('warn','pH is outside the usual range',`Usually held at pH ${sp.ph[0]}–${sp.ph[1]}; this works out at ${m.ph.toFixed(2)}.`,'Unverified species record');
  else add('ok','pH suits the species',`Within the usual ${sp.ph[0]}–${sp.ph[1]}.`,'Unverified species record');
  if(T<sp.t[0]||T>sp.t[1])add('warn','Temperature is outside the usual range',`Usually ${sp.t[0]}–${sp.t[1]} °C; the jar is at ${T} °C.`,'Unverified species record');
  const marine=sp.hab==='marine'||sp.hab==='hypersaline';
  if(marine&&m.tds<5)add('warn','Marine species in nearly fresh water',
   `Dissolved solids work out at about ${m.tds.toFixed(1)} g/L. Switch the base water to seawater, or add sea salt.`,'Element sum');
  if(sp.hab==='hypersaline'&&m.tds>=5&&m.tds<60)add('info','This one likes it saltier still',
   `${m.tds.toFixed(0)} g/L is ordinary seawater. Dunaliella is usually run well above that, which is most of how it keeps competitors out.`,'Unverified species record');
  if(sp.hab==='fresh'&&m.tds>10)add('warn','Freshwater species in salty water',`Dissolved solids are about ${m.tds.toFixed(0)} g/L.`,'Element sum');
  if(sp.diatom)add(sp.noSi?'ok':(m.el.Si>0?'ok':'warn'),m.el.Si>0?'Silicon is present':'No silicon',
   sp.noSi?'Most diatoms need silicate for their shells. This species is the well-known exception and grows without it.':'Diatoms build silica shells and stop dividing without silicate.','Unverified species record');
  if(m.mean<sp.ik*0.3)add('warn','Cells are light-starved',
   `Mean irradiance inside the culture is about ${m.mean.toFixed(0)} µmol/m²/s against roughly ${sp.ik} to saturate. Use a thinner vessel, more light, or harvest at a lower density.`,'Beer–Lambert, assumed k');
  else if(m.I0>sp.ik*3)add('warn','Surface light may inhibit',
   `Incident light is ${m.I0.toFixed(0)} against saturation near ${sp.ik}. Cells at the wall may photoinhibit while the middle stays dark.`,'Beer–Lambert, assumed k');
  else add('ok','Light regime looks workable',`Mean irradiance about ${m.mean.toFixed(0)} µmol/m²/s.`,'Beer–Lambert, assumed k');}
 return out}

// Reference media that are known to stay clear in practice. Seawater is
// naturally supersaturated with calcium phosphate and carbonate and does not
// precipitate, because magnesium and dissolved organics inhibit nucleation.
// So a seawater recipe is judged against f/2, not against a freshwater one.
const REF={di:'BG-11',seawater:'f/2 + Si'};
const _ref={};
function refIAP(b){
 if(_ref[b]!=null)return _ref[b];
 const nm=REF[b];let ca=0,p=0,alk=0,dic=0;
 for(const [f,a,u] of MEDIA[nm].r){
  const M=molarMass(f);if(!M)continue;
  const x=u==='g/L'?a:a/1000,mol=x/M,e=parseFormula(f);
  ca+=mol*(e.Ca||0);p+=mol*(e.P||0);
  const c=COMPOUNDS.find(q=>q.f===f);
  if(c?.carbEq)alk+=mol*c.carbEq;if(c?.dic)dic+=mol*c.dic}
 const sea=b==='seawater';
 if(sea){ca+=SEAWATER.mg.Ca/1000/AM.Ca;alk+=SEAWATER.alk;dic+=SEAWATER.dic}
 _ref[b]=calciumPhosphateIAP(ca,p,pHOpen(alk,PCO2.air,sea)??8);
 return _ref[b]}

// ---- rendering ------------------------------------------------------------
function render(){
 const m=model(),c=checks(m);
 const num=(v,d)=>v==null?'–':v.toFixed(d);
 $('flags').innerHTML=c.map(f=>`<li class="i-${f.lvl}"><i>${f.lvl==='bad'?'✕':f.lvl==='warn'?'!':f.lvl==='info'?'i':'✓'}</i><div><b>${esc(f.b)}</b><span>${esc(f.s)}</span><em>${esc(f.basis)}</em></div></li>`).join('');

 // pH panel
 const ph=$('phout');
 ph.innerHTML=m.alk<=0
  ? `<p class="note">This recipe has no carbonate alkalinity, so its pH is not set by the chemistry here — it is whatever you titrate it to, and it will drift as the culture breathes. Add bicarbonate or carbonate, or switch the base water to seawater, to get a computed value.</p>`
  : `<div class="three">
     <div><span>Freshly made, sealed</span><b>${num(m.phSealed,2)}</b><em>fixed total carbon</em></div>
     <div><span>Held at ${$('carb').selectedOptions[0].text.toLowerCase()}</span><b>${num(m.phGas,2)}</b><em>fixed CO₂ pressure</em></div>
     <div><span>Alkalinity</span><b>${(m.alk*1000).toFixed(2)}</b><em>meq/L carbonate</em></div></div>
     <p class="note">Carbonate equilibrium at 25 °C${m.sea?', using salinity-corrected constants for seawater':', freshwater constants'}. Activity coefficients are not applied, so read these to about a tenth of a pH unit.</p>`;

 // comparison
 const names=Object.keys(MEDIA).filter(x=>MEDIA[x].r.length);
 let best=null;
 for(const nm of names){const d=compare(m,nm);if(!best||d.score<best.score)best={nm,...d}}
 if(best){
  const M=MEDIA[best.nm];
  $('cmpn').innerHTML=`Closest published recipe: <b>${esc(best.nm)}</b>${M.cite?' · '+esc(M.cite):''}. ${esc(M.note)}`;
  $('cmp').innerHTML='<tr><th>Element</th><th class="n">Yours</th><th class="n">'+esc(best.nm)+'</th><th class="n">Ratio</th></tr>'+best.html}

 fillStages(m,c);
 drawProfile(m);drawJar(m,c);
}

// ---- the one template, filled five times ----------------------------------
const WATERS={di:{n:'Deionised water',c:'#cfe9f3',d:'#7fb6cd',
  line:'Empty. Everything the culture gets, you put there yourself.',
  facts:[['Dissolved solids','0 g/L'],['Alkalinity','none'],['Calcium','0 mg/L'],['Magnesium','0 mg/L']],
  note:'Freshwater recipes such as BG-11 and Zarrouk assume you start here.'},
 seawater:{n:'Filtered seawater',c:'#4aa3c7',d:'#15516e',
  line:'Already carrying most of what a marine alga needs. A recipe only tops it up.',
  facts:[['Dissolved solids','35 g/L'],['Alkalinity','2.3 meq/L'],['Calcium','416 mg/L'],['Magnesium','1,295 mg/L']],
  note:'Marine recipes such as f/2 list only what you add on top of the sea.'}};
const MEDCOL={'BG-11':['#7fe08f','#2a6f1d'],'f/2 + Si':['#8fd0f0','#1b5d80'],'Zarrouk':['#6fdede','#0c6f72'],
 'BG-11 (no N)':['#bfe0a0','#4a6b2a'],'Empty jar':['#d8ddda','#7d8a85']};
const RIGS=[
 ['Flask on a windowsill','#ffe9a8','#b08a20','A litre on a sill. Cheap, and the light is whatever the day gives you.',
  {ppfd:60,pp:12,path:60,vol:1,biom:.3,temp:26,carb:'air'},'Light swings with the weather, so growth does too.'],
 ['Lab shaker','#eef3f0','#8d9c96','Controlled light and a steady temperature. Where most published numbers come from.',
  {ppfd:120,pp:16,path:40,vol:1,biom:.8,temp:25,carb:'co2'},'Reproducible, and nothing like production scale.'],
 ['Outdoor raceway','#ffd36b','#a06b10','A shallow pond stirred by a paddle. Cheap per litre, hard to keep clean.',
  {ppfd:400,pp:12,path:200,vol:1000,biom:.5,temp:30,carb:'air'},'Open to the sky, so open to everything else as well.'],
 ['Tubular reactor','#9fe3c6','#1d7d5c','Closed tubes, strong light, dense culture.',
  {ppfd:300,pp:16,path:50,vol:100,biom:2,temp:28,carb:'co2'},'Dense culture shades itself: watch the light at the cells.'],
 ['Beside a flue stack','#c8bda6','#6c5c3c','Fed on conditioned exhaust from an industrial plant.',
  {ppfd:250,pp:12,path:60,vol:500,biom:1.5,temp:32,carb:'flue'},'Hot and acidifying, and not food-grade without an assay.']];
let curRig=1;

const fmt=(v,d,u)=>(v==null?'–':v.toFixed(d))+(u?' '+u:'');
function fill(i,{t,c,l,facts,n}){
 $('t'+i).textContent=t;$('c'+i).innerHTML=c||'';$('l'+i).textContent=l||'';
 $('f'+i).innerHTML=(facts||[]).map(([a,b])=>`<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('');
 $('n'+i).textContent=n||''}

function fillStages(m,c){
 const S=SPECIES[curSp],look=S.v.look;
 const S0=document.documentElement.style;
 S0.setProperty('--band',look.band);S0.setProperty('--cell',look.c);
 // five distinguishable tones so each sliver tells you which drawer it is
 S0.setProperty('--b1',shade(look.band,.26));S0.setProperty('--b2',look.band);
 S0.setProperty('--b3',shade(look.band,-.2));S0.setProperty('--b4',shade(look.band,-.4));
 S0.setProperty('--b5',shade(look.band,.1));
 // 1 algae
 fill(1,{t:S.n,c:`<em>${esc(S.sci)}</em>, ${esc(S.grp)}`,l:S.line,
  facts:S.can.map(([a,b])=>[a,b]),n:'Watch out: '+S.care});
 // 2 water
 const w=WATERS[base];
 fill(2,{t:w.n,c:`Base water · ${S.v.hab==='marine'||S.v.hab==='hypersaline'?'this species is marine':'this species is freshwater'}`,
  l:w.line,facts:w.facts,n:w.note});
 // 3 recipe
 const M=MEDIA[curMed];
 fill(3,{t:curMed,c:M.cite?esc(M.cite):'your own recipe',l:M.note,
  facts:[['Compounds',String(rows.length)],['Nitrogen',fmt(m.mg.N,0,'mg/L')],['Phosphorus',fmt(m.mg.P,2,'mg/L')],
   ['Carbonate alkalinity',m.alk>0?fmt(m.alk*1000,2,'meq/L'):'none']],
  n:'Usual medium for this species: '+S.v.med+'.'});
 // 4 rig
 const R=RIGS[curRig]||null;
 fill(4,{t:R?R[0]:'Your own settings',c:R?'Preset · adjust anything below':'Adjusted by hand',
  l:R?R[3]:'Every value set by you.',
  facts:[['Light',`${g('ppfd')} µmol · ${g('pp')} h`],['Temperature',g('temp')+' °C'],
   ['Depth and volume',`${g('path')} mm · ${g('vol')} L`],['Gas',$('carb').selectedOptions[0].text]],
  n:R?R[5]:''});
 // 5 result
 const bad=c.filter(f=>f.lvl==='bad'),warn=c.filter(f=>f.lvl==='warn');
 const st=$('st5');st.classList.toggle('bad',!!bad.length);st.classList.toggle('warn',!bad.length&&!!warn.length);
 fill(5,{t:bad.length?'This will not grow.':warn.length?(warn.length===1?'One thing to check.':warn.length+' things to check.'):'Ready to inoculate.',
  c:`${esc(S.n)} · ${esc(curMed)} · ${esc(R?R[0]:'custom rig')}`,
  l:(bad.length?bad:warn.length?warn:[]).map(f=>f.b).join('. ')+((bad.length||warn.length)?'.':'Nothing in this recipe looks like it will stop the culture.'),
  facts:[['pH',fmt(m.ph,2)+(m.manual?' (set)':'')],['Nitrogen to phosphorus',m.np!=null?m.np.toFixed(0)+' : 1':'–'],
   ['Light reaching the cells',fmt(m.mean,0,'µmol')],['Dissolved solids',fmt(m.tds,2,'g/L')]],
  n:'The full working is below.'});
}

function shade(hex,amt){
 const h=hex.replace('#','');const n=parseInt(h,16);
 let r=(n>>16)&255,gg=(n>>8)&255,b=n&255;
 const f=v=>Math.max(0,Math.min(255,Math.round(v+(amt<0?v*amt:(255-v)*amt))));
 return `rgb(${f(r)},${f(gg)},${f(b)})`}

function compare(m,nm){
 const o={};let alk=0,dic=0;
 for(const [f,a,u] of MEDIA[nm].r){
  const M=molarMass(f);if(!M)continue;
  const x=u==='g/L'?a:a/1000,mol=x/M,e=parseFormula(f);
  for(const k in e)if(AM[k])o[k]=(o[k]||0)+mol*e[k];
  const c=COMPOUNDS.find(q=>q.f===f);if(c?.carbEq)alk+=mol*c.carbEq;if(c?.dic)dic+=mol*c.dic}
 if(MEDIA[nm].base==='seawater')for(const k in SEAWATER.mg)o[k]=(o[k]||0)+SEAWATER.mg[k]/1000/AM[k];
 const keys=['N','P','K','Mg','Ca','S','Na','Fe'];let score=0,html='';
 for(const k of keys){
  const mine=(m.el[k]||0)*AM[k]*1000,theirs=(o[k]||0)*AM[k]*1000;
  const rt=theirs>0?mine/theirs:(mine>0?null:1);
  if(rt!=null)score+=Math.abs(Math.log10(Math.max(rt,1e-4)));else score+=4;
  const off=rt==null||rt>3||rt<0.33;
  html+=`<tr><td>${ELNAME[k]}</td><td class="n">${mine?mine.toFixed(mine<1?2:1):'0'}</td><td class="n">${theirs?theirs.toFixed(theirs<1?2:1):'0'}</td><td class="n"${off?' style="color:var(--warn)"':''}>${rt==null?'added':theirs===0?'–':rt.toFixed(2)+'×'}</td></tr>`}
 return {score,html}}

// ---- drawing --------------------------------------------------------------
function drawProfile(m){
 const cv=$('prof'),q=Math.min(devicePixelRatio||1,2),W=cv.clientWidth||300,H=cv.clientHeight||210;
 cv.width=W*q;cv.height=H*q;const x=cv.getContext('2d');x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,W,H);
 const ink=getComputedStyle(document.body).color,acc=getComputedStyle($('ac')).color;
 const pad={l:46,r:14,t:14,b:32},w=W-pad.l-pad.r,h=H-pad.t-pad.b;
 x.strokeStyle=ink;x.globalAlpha=.25;x.lineWidth=1;
 x.beginPath();x.moveTo(pad.l,pad.t);x.lineTo(pad.l,pad.t+h);x.lineTo(pad.l+w,pad.t+h);x.stroke();x.globalAlpha=1;
 const I0=m.I0||1;
 x.beginPath();
 for(let i=0;i<=w;i++){const z=m.L*i/w,I=I0*Math.exp(-m.a*z);const y=pad.t+h-(I/I0)*h;i?x.lineTo(pad.l+i,y):x.moveTo(pad.l+i,y)}
 x.strokeStyle=acc;x.lineWidth=2.5;x.stroke();
 const comp=10,yC=pad.t+h-(comp/I0)*h;
 if(yC>pad.t&&yC<pad.t+h){x.fillStyle=acc;x.globalAlpha=.12;x.fillRect(pad.l,yC,w,pad.t+h-yC);x.globalAlpha=1;
  x.setLineDash([4,4]);x.strokeStyle=ink;x.globalAlpha=.4;x.beginPath();x.moveTo(pad.l,yC);x.lineTo(pad.l+w,yC);x.stroke();x.setLineDash([]);x.globalAlpha=1}
 x.fillStyle=ink;x.globalAlpha=.65;x.font='12px Inter,system-ui,sans-serif';
 x.fillText(I0.toFixed(0),4,pad.t+10);x.fillText('0',4,pad.t+h);
 x.fillText('surface',pad.l,H-8);x.textAlign='right';x.fillText((m.L*1000).toFixed(0)+' mm',pad.l+w,H-8);
 x.textAlign='left';x.globalAlpha=1}

let tAnim=0,drops=[],cells=[],cellKey='';
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const BUBS=Array.from({length:26},()=>({x:Math.random(),o:Math.random(),r:Math.random()}));
const FLAKES=Array.from({length:50},()=>({x:Math.random(),y:Math.random(),r:Math.random(),p:Math.random()*6.28}));
const rnd=(a,b)=>a+Math.random()*(b-a);

// cell shapes, drawn at the origin with radius r
const SHAPE={
 ball(x,r,c,d){x.beginPath();x.arc(0,0,r,0,6.283);x.fillStyle=d;x.fill();
  x.beginPath();x.arc(-r*.12,-r*.14,r*.78,0,6.283);x.fillStyle=c;x.fill();
  x.beginPath();x.arc(-r*.34,-r*.36,r*.22,0,6.283);x.fillStyle='rgba(255,255,255,.55)';x.fill()},
 coil(x,r,c,d,p,t){x.lineCap='round';
  for(const [w,col] of [[r*.46,d],[r*.2,c]]){x.beginPath();
   for(let i=0;i<=40;i++){const u=i/40,px=(u-.5)*r*4.4,py=Math.sin(u*24+p+t*.03)*r*.6;i?x.lineTo(px,py):x.moveTo(px,py)}
   x.strokeStyle=col;x.lineWidth=w;x.stroke()}},
 swim(x,r,c,d,p,t){x.strokeStyle=d;x.lineWidth=1.3;const b=Math.sin(t*.12+p)*.45;
  for(const sgn of [-1,1]){x.beginPath();x.moveTo(r*.9,0);
   x.quadraticCurveTo(r*1.7,sgn*r*(.9+b),r*(1.2-b),sgn*r*1.7);x.stroke()}
  x.save();x.scale(1.2,1);SHAPE.ball(x,r,c,d);x.restore()},
 boat(x,r,c,d){x.beginPath();x.moveTo(-r*1.7,0);x.quadraticCurveTo(0,-r*.8,r*1.7,0);
  x.quadraticCurveTo(0,r*.8,-r*1.7,0);x.fillStyle=d;x.fill();
  x.beginPath();x.ellipse(0,0,r*.8,r*.24,0,0,6.283);x.fillStyle=c;x.fill();
  x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=.9;
  x.beginPath();x.moveTo(-r*1.2,0);x.lineTo(r*1.2,0);x.stroke()},
 slime(x,r,c,d){x.beginPath();x.arc(0,0,r*1.8,0,6.283);x.fillStyle='rgba(255,120,180,.14)';x.fill();SHAPE.ball(x,r,c,d)},
 beads(x,r,c,d,p,t){for(let i=0;i<11;i++){x.save();
  x.translate((i-5)*r*1.8,Math.sin(i*.55+p+t*.02)*r*1.8);
  if(i===3||i===8){x.beginPath();x.arc(0,0,r*1.25,0,6.283);x.fillStyle='#f3f0c0';x.fill();
   x.strokeStyle=d;x.lineWidth=1.2;x.stroke()}else SHAPE.ball(x,r,c,d);x.restore()}}};

function rebuildCells(sp,X,W,empty){
 const key=(sp?sp.n:'none')+'|'+Math.round(X*8)+'|'+Math.round(W)+'|'+empty;
 if(key===cellKey)return;cellKey=key;
 const n=(sp&&!empty)?Math.max(5,Math.min(34,Math.round(6+X*32))):0;
 cells=Array.from({length:n},()=>({x:Math.random(),y:Math.random(),r:rnd(.7,1.25),
  a:rnd(0,6.28),p:rnd(0,6.28),vx:rnd(-.5,.5),vy:rnd(-.4,.4)}));}

const OFF=document.createElement('canvas');
function drawJar(m,c){
 const list=[...document.querySelectorAll('.jarc')];if(!list.length)return;
 const cv=OFF,q=Math.min(devicePixelRatio||1,2),W=list[0].clientWidth||340,H=list[0].clientHeight||340;
 if(!W||!H)return;
 cv.width=W*q;cv.height=H*q;
 const x=cv.getContext('2d');x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,W,H);
 const css=getComputedStyle(document.documentElement);
 const ACC=css.getPropertyValue('--acc').trim()||'#3ee08f';
 const BAD=css.getPropertyValue('--bad').trim()||'#ff7a6b';
 const DIM=css.getPropertyValue('--dim').trim()||'#8aa49d';
 const fatal=c.some(f=>f.lvl==='bad');
 const hazy=c.some(f=>/calcium phosphate/i.test(f.b)&&f.lvl!=='ok');
 const sp=SPECIES[curSp],look=sp&&sp.v&&sp.v.look;
 const t=tAnim,carb=$('carb').value,sea=base==='seawater';

 const jw=Math.min(196,W*.60),jx=W/2-jw/2,rx=jw/2,ry=jw*.15;
 const top=H*.19,bot=H*.84,wt=top+H*.055;
 const lit=Math.min(1,(m.I0||0)/450),dens=Math.min(.8,(m.X||0)*.5);
 const empty=!rows.length&&!sea;
 rebuildCells(sp&&sp.v?sp:null,m.X,W,empty);

 // shaft of light
 x.save();x.globalCompositeOperation='lighter';
 const N=46,th=jw*.26,bh=jw*.62,peak=.05+lit*.115;
 for(let i=0;i<N;i++){const u0=i/N*2-1,u1=(i+1)/N*2-1,d=Math.abs((u0+u1)/2);
  const fall=Math.pow(Math.max(0,1-d*d),1.7);if(fall<.002)continue;
  const gr=x.createLinearGradient(0,0,0,bot);
  gr.addColorStop(0,`rgba(255,216,126,${peak*fall})`);
  gr.addColorStop(.5,`rgba(255,216,126,${peak*fall*.45})`);
  gr.addColorStop(1,'rgba(255,216,126,0)');
  x.fillStyle=gr;x.beginPath();
  x.moveTo(W/2+u0*th,0);x.lineTo(W/2+u1*th,0);x.lineTo(W/2+u1*bh,bot);x.lineTo(W/2+u0*bh,bot);
  x.closePath();x.fill()}
 const halo=x.createRadialGradient(W/2,bot,2,W/2,bot,jw*.95);
 halo.addColorStop(0,fatal?`${BAD}3a`:(look?look.c+'34':`${ACC}30`));halo.addColorStop(1,'rgba(0,0,0,0)');
 x.fillStyle=halo;x.beginPath();x.ellipse(W/2,bot,jw*.95,ry*2.1,0,0,6.283);x.fill();
 x.restore();

 const body=()=>{x.beginPath();x.moveTo(jx,top);x.lineTo(jx,bot-ry);
  x.ellipse(W/2,bot-ry,rx,ry,0,Math.PI,0,true);x.lineTo(jx+jw,top);x.closePath()};
 const liquid=()=>{x.beginPath();x.moveTo(jx+2,wt);x.lineTo(jx+2,bot-ry);
  x.ellipse(W/2,bot-ry,rx-2,ry-1,0,Math.PI,0,true);x.lineTo(jx+jw-2,wt);
  x.ellipse(W/2,wt,rx-2,ry-1,0,0,Math.PI,true);x.closePath()};

 x.save();body();x.clip();x.fillStyle='rgba(255,255,255,.03)';x.fillRect(0,0,W,H);x.restore();

 x.save();liquid();x.clip();
 // water tint: species colour when one is chosen, bluer for seawater
 const lg=x.createLinearGradient(0,wt,0,bot);
 const baseTint=fatal?'120,70,66':sea?'46,150,190':'62,200,160';
 lg.addColorStop(0,`rgba(${baseTint},${.14+dens*.3})`);
 lg.addColorStop(1,`rgba(${fatal?'60,26,24':sea?'8,40,70':'8,54,46'},${.5+dens*.35})`);
 x.fillStyle=lg;x.fillRect(0,0,W,H);
 x.globalCompositeOperation='lighter';
 const atten=x.createLinearGradient(0,wt,0,bot-ry);
 const stop=Math.max(.04,Math.min(1,1/Math.max(m.a*m.L,.55)));
 atten.addColorStop(0,`rgba(255,228,160,${.12+lit*.28})`);
 atten.addColorStop(stop,'rgba(255,228,160,0)');
 x.fillStyle=atten;x.fillRect(0,0,W,H);x.globalCompositeOperation='source-over';

 // what is precipitating
 if(hazy){for(const f of FLAKES){
  const fy=still?f.y:(f.y+t*.0012*(.3+f.r))%1;
  const px=jx+6+f.x*(jw-12),py=wt+4+fy*(bot-ry-wt-4);
  x.beginPath();x.arc(px+Math.sin(t*.02+f.p)*3,py,.7+f.r*1.6,0,6.283);
  x.fillStyle=`rgba(236,245,255,${.25+f.r*.4})`;x.fill()}}

 // the cells themselves
 const spd=still?0:(0.35+Math.max(0,(g('temp')-10))/60);
 for(const cl of cells){
  const px=jx+10+((cl.x+(still?0:t*.0006*cl.vx*spd)%1+1)%1)*(jw-20);
  const py=wt+8+((cl.y+(still?0:t*.0005*cl.vy*spd)%1+1)%1)*(bot-ry-wt-12);
  x.save();x.translate(px,py);x.rotate(cl.a+(still?0:Math.sin(t*.01+cl.p)*.25));
  const r=look.z*cl.r*(W/430);
  if(fatal){x.globalAlpha=.5;SHAPE.ball(x,r*.7,'#8a9690','#4b5450')}
  else SHAPE[look.shape](x,r,look.c,look.d,cl.p,t);
  x.restore();x.globalAlpha=1}

 // gas
 if(carb!=='none'){
  const count=carb==='air'?7:carb==='co2'?18:26;
  const tint=carb==='flue'?'210,205,190':'225,255,240';
  for(let i=0;i<count;i++){const b=BUBS[i%BUBS.length];
   const by=bot-ry-((still?b.o:(b.o+t*.004*(1+b.r)))%1)*(bot-ry-wt);
   const bx=jx+10+((b.x*7.13+i*.137)%1)*(jw-20)+(still?0:Math.sin(by*.09+b.o*6)*5);
   const br=(carb==='air'?1:1.5)+b.r*2.4;
   x.beginPath();x.arc(bx,by,br,0,6.283);
   x.strokeStyle=`rgba(${tint},${carb==='flue'?.45:.55})`;x.lineWidth=1;x.stroke()}}

 // crystals dropping in
 for(const d of drops){
  const py=wt-40+d.t*d.t*2.2;
  if(py>bot-ry)continue;
  x.save();x.translate(jx+jw*d.x,py);x.rotate(d.t*.12);
  const sz=5*(1-Math.max(0,(py-wt)/(bot-ry-wt))*.8);
  x.fillStyle=`rgba(255,255,255,${Math.max(0,1-Math.max(0,(py-wt)/90))*.9})`;
  x.fillRect(-sz/2,-sz/2,sz,sz);x.restore()}
 x.restore();

 // ripple when something lands
 const land=drops.find(d=>Math.abs(wt-40+d.t*d.t*2.2-wt)<30&&d.t>2);
 if(land){const k=1-Math.min(1,(land.t-2)/22);
  x.beginPath();x.ellipse(W/2,wt,(rx-2)*(1-k),(ry-1)*(1-k),0,0,6.283);
  x.strokeStyle=`rgba(255,255,255,${k*.5})`;x.lineWidth=1.6;x.stroke()}

 x.beginPath();x.ellipse(W/2,wt,rx-2,ry-1,0,0,6.283);
 x.fillStyle=`rgba(${fatal?'255,160,150':sea?'170,225,255':'150,255,205'},.15)`;x.fill();
 x.strokeStyle=`rgba(${fatal?'255,170,160':sea?'180,230,255':'160,255,210'},.48)`;x.lineWidth=1.3;x.stroke();

 x.strokeStyle=fatal?BAD:'rgba(220,245,238,.5)';x.lineWidth=1.6;body();x.stroke();
 x.beginPath();x.ellipse(W/2,top,rx,ry,0,0,6.283);x.stroke();
 x.beginPath();x.ellipse(W/2,top+3,rx-3,ry-1.5,0,0,6.283);
 x.strokeStyle='rgba(220,245,238,.2)';x.lineWidth=1;x.stroke();
 const hl=(ox,w0,a)=>{x.beginPath();x.moveTo(jx+rx+ox,top+ry*1.3);x.lineTo(jx+rx+ox,bot-ry*1.6);
  x.strokeStyle=`rgba(255,255,255,${a})`;x.lineWidth=w0;x.lineCap='round';x.stroke()};
 hl(-rx*.70,5,.16);hl(-rx*.56,2,.09);hl(rx*.74,3,.08);

 x.textAlign='center';x.fillStyle='rgba(255,255,255,.72)';x.font='500 11.5px Inter,system-ui,sans-serif';
 x.fillText(`${(m.I0||0).toFixed(0)} µmol · ${g('pp')} h · ${g('temp')} °C`,W/2,Math.max(13,top-ry-15));
 x.fillText(`${g('path')} mm path · ${g('vol')} L · ${sea?'seawater':'deionised'}`,W/2,Math.min(H-6,bot+ry+20));
 x.textAlign='left';

 for(const el of list){if(el.width!==cv.width||el.height!==cv.height){el.width=cv.width;el.height=cv.height}
  const k2=el.getContext('2d');k2.setTransform(1,0,0,1,0,0);k2.clearRect(0,0,el.width,el.height);k2.drawImage(cv,0,0)}
 if(!still&&!rafOn){rafOn=true;requestAnimationFrame(tick)}
}
let rafOn=false;
function splash(n){for(let i=0;i<n;i++)drops.push({x:rnd(.22,.78),t:-i*3});
 if(!rafOn&&!still){rafOn=true;requestAnimationFrame(tick)}}
function tick(){rafOn=false;tAnim+=1;
 if(document.hidden)return;
 for(const d of drops)d.t+=1;
 drops=drops.filter(d=>d.t<70);
 const m=model();drawJar(m,checks(m))}

// ---- UI -------------------------------------------------------------------
const GCOL={macro:'#7fe08f',trace:'#8fb4f0',vitamin:'#ffd36b',buffer:'#6fdede',chelator:'#c8a4ff',organic:'#c9c9c9'};
const rowHtml=(r,i)=>`<div class="rowline"><i class="gdot" style="background:${GCOL[r.g]||'#c9c9c9'}" title="${esc(r.g)}"></i><div><b>${esc(r.n)}</b><small>${esc(r.f)} · ${r.M?r.M.toFixed(2)+' g/mol':'unknown mass'}</small></div>
 <input type="number" step="any" value="${r.a}" data-i="${i}" data-k="a" aria-label="Amount of ${esc(r.n)}">
 <select data-i="${i}" data-k="u" aria-label="Unit for ${esc(r.n)}">${['g/L','mg/L','mM','µM'].map(u=>`<option${u===r.u?' selected':''}>${u}</option>`).join('')}</select>
 <button class="x" data-del="${i}" type="button" aria-label="Remove ${esc(r.n)}">×</button></div>`;
function syncShelf(id,val){for(const q of $(id).children)q.setAttribute('aria-pressed',String(q.dataset.k===String(val)))}
function paint(){$('rows').innerHTML=rows.length?rows.map(rowHtml).join(''):'<p class="hint">Empty. Pick a recipe above, or add a compound below.</p>';render()}

function load(nm){
 const M=MEDIA[nm];if(!M)return;curMed=nm;base=M.base;
 cellKey='';
 rows=M.r.map(([f,a,u])=>{const c=LIB.find(x=>x.f===f);return{n:c?c.n:f,f,a,u,M:molarMass(f),g:c?c.g:'macro',carbEq:c?.carbEq,dic:c?.dic}});
 syncShelf('sh3',nm);
 splash(Math.min(6,M.r.length));paint()}

function addQ(){
 const v=$('q').value.trim();if(!v)return;
 const hit=findC(v),f=hit?hit.f:v,M=molarMass(f);
 if(!M){$('qhint').innerHTML=`<span class="er">Could not read “${esc(v)}”. Try a formula such as CaCl2·2H2O, or pick from the list.</span>`;return}
 const anh=!/[··*]/.test(f)&&LIB.find(c=>c.f.startsWith(f+'·'));
 rows.push({n:hit?hit.n:f,f,a:parseFloat($('qa').value)||0,u:$('qu').value,M,g:hit?hit.g:'macro',carbEq:hit?.carbEq,dic:hit?.dic});
 $('qhint').innerHTML=anh
  ? `<span class="wr">Added anhydrous ${esc(f)} at ${M.toFixed(2)} g/mol. Most labs stock ${esc(anh.f)} at ${anh.M.toFixed(2)} g/mol — picking the wrong one puts you out by ${((anh.M/M-1)*100).toFixed(0)}%.</span>`
  : `Added ${esc(f)}, ${M.toFixed(2)} g/mol.`;
 $('q').value='';splash(1);paint()}

function boot(){
 $('cl').innerHTML=LIB.map(c=>`<option value="${esc(c.n)}">${esc(c.f)}</option>`).join('');
 const dot=(c,d)=>`radial-gradient(circle at 35% 30%,${c},${d})`;
 const shelf=(id,items,on,fn)=>{$(id).innerHTML=items.map((it,k)=>
   `<button type="button" data-k="${esc(String(it.k))}" aria-pressed="${it.k===on}"><i style="background:${dot(it.c,it.d)}"></i>${esc(it.n)}</button>`).join('');
  $(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;
   fn(b.dataset.k);
   for(const q of $(id).children)q.setAttribute('aria-pressed',String(q===b));
   const sh=$(id);sh.scrollTo({left:b.offsetLeft-sh.offsetLeft-sh.clientWidth/2+b.clientWidth/2,behavior:still?'auto':'smooth'});
   cellKey='';render()}};

 shelf('sh1',SPECIES.map((sp,k)=>({k,n:sp.n,c:sp.v.look.c,d:sp.v.look.d})),0,k=>{curSp=+k;splash(1)});
 shelf('sh2',Object.keys(WATERS).map(k=>({k,n:WATERS[k].n,c:WATERS[k].c,d:WATERS[k].d})),'di',k=>{base=k});
 shelf('sh3',Object.keys(MEDIA).map(k=>({k,n:k,c:MEDCOL[k][0],d:MEDCOL[k][1]})),'BG-11',k=>{load(k);syncShelf('sh2',base)});
 shelf('sh4',RIGS.map((r0,k)=>({k,n:r0[0],c:r0[1],d:r0[2]})),1,k=>{curRig=+k;
  const v=RIGS[curRig][4];for(const q in v){const el=$(q);if(el)el.value=v[q]}});
 $('sh5').innerHTML=[['Algae','st1'],['Water','st2'],['Recipe','st3'],['Rig','st4']].map(([n,t])=>
  `<button type="button" data-t="${t}"><i style="background:rgba(255,255,255,.25)"></i>Change the ${n.toLowerCase()}</button>`).join('');
 $('sh5').onclick=e=>{const b=e.target.closest('button');if(b)$(b.dataset.t).scrollIntoView({behavior:still?'auto':'smooth'})};

 for(const id of ['ppfd','pp','path','vol','biom','temp','carb'])$(id).addEventListener('input',()=>{
  curRig=-1;for(const q of $('sh4').children)q.setAttribute('aria-pressed','false')});

 const mx=Math.max(...PHYLA.map(p=>p[2]));
 $('phyla').innerHTML=PHYLA.map(p=>`<div class="ph"><div><h4>${esc(p[0])}</h4><p>${esc(p[1])}</p></div><div class="bar"><i style="width:${(p[2]/mx*76).toFixed(1)}%"></i>${p[2].toLocaleString('en-US')}</div></div>`).join('');

 $('rows').addEventListener('input',e=>{const i=e.target.dataset.i;if(i==null)return;
  const r=rows[+i];if(e.target.dataset.k==='a')r.a=parseFloat(e.target.value)||0;else r.u=e.target.value;render()});
 $('rows').addEventListener('change',e=>{if(e.target.dataset.k==='u')render()});
 $('rows').addEventListener('click',e=>{const d=e.target.dataset.del;if(d!=null){rows.splice(+d,1);paint()}});
 $('qadd').onclick=addQ;
 $('q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addQ()}});
 $('phmode').onchange=()=>{$('phwrap').style.display=$('phmode').value==='manual'?'':'none';render()};
 for(const id of ['vol','ppfd','pp','path','biom','temp','ph','kabs','carb','ster'])$(id).addEventListener('input',render);

 $('copy').onclick=async()=>{
  const t=JSON.stringify({base,rows:rows.map(r=>[r.f,r.a,r.u]),
   c:{vol:g('vol'),ppfd:g('ppfd'),pp:g('pp'),path:g('path'),biom:g('biom'),temp:g('temp'),kabs:g('kabs'),carb:$('carb').value,ster:$('ster').value}});
  try{await navigator.clipboard.writeText(t);$('copy').textContent='Copied'}catch(e){$('copy').textContent='Could not copy'}
  setTimeout(()=>$('copy').textContent='Copy recipe',1600)};
 $('sheet').onclick=()=>{
  const V=g('vol')||1,M=MEDIA[curMed],sep=M?.separate||[];
  const lines=rows.map(r=>{const x=gl(r);const amt=x==null?'?':(x*V<0.1?(x*V*1000).toFixed(2)+' mg':(x*V).toFixed(3)+' g');
   return `${r.n} (${r.f}) — ${amt}${sep.includes(r.f)?'   [separate sterile stock]':''}`}).join('\n');
  const t=`JAR prep sheet\nBase water: ${base==='seawater'?'filtered seawater':'deionised water'}\nVolume: ${V} L\nSterilisation: ${$('ster').value}\n\n${lines}\n\nCheck every weight before use. Prototype output.`;
  navigator.clipboard?.writeText(t).then(()=>{$('sheet').textContent='Sheet copied';setTimeout(()=>$('sheet').textContent='Copy prep sheet',1600)},()=>{})};

 const st=selfTest();
 $('stsum').textContent=`${st.pass} of ${st.total} checks pass`;
 $('stsum').className=st.pass===st.total?'ok':'er';
 $('strows').innerHTML=st.rows.map(([n,p])=>`<li class="${p?'i-ok':'i-bad'}"><i>${p?'✓':'✕'}</i><div><b>${esc(n)}</b></div></li>`).join('');

 const ro=new ResizeObserver(()=>render());for(const el of document.querySelectorAll('.jarc'))ro.observe(el);ro.observe($('prof'));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!rafOn){rafOn=true;requestAnimationFrame(tick)}});
 {const v=RIGS[1][4];for(const q in v){const el=$(q);if(el)el.value=v[q]}}
 load('BG-11');syncShelf('sh2',base)}
boot();
}
