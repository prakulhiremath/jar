// Pure chemistry. No DOM. Every function here is meant to be testable on its own.

export const AM={H:1.008,Li:6.94,B:10.81,C:12.011,N:14.007,O:15.999,F:18.998,Na:22.990,Mg:24.305,
Al:26.982,Si:28.085,P:30.974,S:32.06,Cl:35.45,K:39.098,Ca:40.078,V:50.942,Cr:51.996,Mn:54.938,
Fe:55.845,Co:58.933,Ni:58.693,Cu:63.546,Zn:65.38,Se:78.971,Br:79.904,Mo:95.95,I:126.904,Sr:87.62,Ba:137.33};

export const ELNAME={N:'Nitrogen',P:'Phosphorus',K:'Potassium',Na:'Sodium',Mg:'Magnesium',Ca:'Calcium',
S:'Sulfur',Cl:'Chloride',Fe:'Iron',Mn:'Manganese',Zn:'Zinc',Cu:'Copper',Co:'Cobalt',Mo:'Molybdenum',
B:'Boron',Si:'Silicon',C:'Carbon',Se:'Selenium',Ni:'Nickel',I:'Iodine',V:'Vanadium',Br:'Bromide',Sr:'Strontium'};

// ---- formulas -------------------------------------------------------------
function unitParse(s){
 let i=0;
 const num=()=>{let d='';while(i<s.length&&/[0-9.]/.test(s[i]))d+=s[i++];return d?parseFloat(d):1};
 const grp=()=>{const r={};
  while(i<s.length){const c=s[i];
   if(c==='('||c==='['){i++;const inner=grp();if(s[i]===')'||s[i]===']')i++;const n=num();
    for(const k in inner)r[k]=(r[k]||0)+inner[k]*n}
   else if(c===')'||c===']')break;
   else if(/[A-Z]/.test(c)){let el=c;i++;while(i<s.length&&/[a-z]/.test(s[i]))el+=s[i++];r[el]=(r[el]||0)+num()}
   else i++}
  return r};
 return grp()}

/** Element counts for a formula. Handles brackets and hydrates (· or *). */
export function parseFormula(f){
 const out={};
 for(let p of String(f).split(/[··*]/)){
  p=p.trim();if(!p)continue;
  const m=p.match(/^(\d+)(.+)$/),mult=m?parseInt(m[1]):1,body=m?m[2]:p;
  const e=unitParse(body);
  for(const k in e)out[k]=(out[k]||0)+e[k]*mult}
 return out}

/** Molar mass in g/mol, or null if an element is unknown. */
export function molarMass(f){
 const e=parseFormula(f);let m=0,n=0;
 for(const k in e){if(!AM[k])return null;m+=AM[k]*e[k];n++}
 return n?m:null}

// ---- carbonate system -----------------------------------------------------
// Apparent constants at 25 °C. Freshwater: infinite-dilution values.
// Seawater: salinity-corrected apparent constants at S=35, which are very
// different and are why marine media sit near pH 8.1 rather than 8.6.
const FRESH={K1:10**-6.35,K2:10**-10.33,KH:10**-1.47};
const SEA  ={K1:10**-5.86,K2:10**-8.92,KH:10**-1.54};
const KW=10**-14;
export const SEAWATER={salinity:35,alk:2.3e-3,dic:2.1e-3,
 mg:{Cl:19345,Na:10752,S:901,Mg:1295,Ca:416,K:390,C:25,Br:66,Sr:8,B:4.5}};

function solveH(alkOf){
 // alkOf(h) falls as h rises, so bisect geometrically on h (linear in pH)
 let lo=1e-14,hi=1;
 for(let i=0;i<120;i++){const m=Math.sqrt(lo*hi);if(alkOf(m)>0)lo=m;else hi=m}
 return Math.sqrt(lo*hi)}

/** pH of a solution held at a fixed CO2 partial pressure (open to gas). */
export function pHOpen(alk,pco2,sea){
 const K=sea?SEA:FRESH,h2co3=K.KH*pco2;
 if(alk<=0)return null;
 const h=solveH(h=>K.K1*h2co3/h+2*K.K1*K.K2*h2co3/(h*h)+KW/h-h-alk);
 return -Math.log10(h)}

/** pH of a sealed solution with a fixed total dissolved inorganic carbon. */
export function pHClosed(alk,ct,sea){
 const K=sea?SEA:FRESH;
 if(alk<=0||ct<=0)return null;
 const h=solveH(h=>{const a1=1/(1+h/K.K1+K.K2/h),a2=a1*K.K2/h;return ct*(a1+2*a2)+KW/h-h-alk});
 return -Math.log10(h)}

/** Fraction of total phosphate present as free PO4(3-) at a given pH. */
export function phosphateAlpha3(pH){
 const h=10**-pH,K1=10**-2.15,K2=10**-7.20,K3=10**-12.35;
 return 1/(1+h/K3+h*h/(K2*K3)+h*h*h/(K1*K2*K3))}

/** Ion activity product for calcium phosphate, ignoring activity coefficients. */
export function calciumPhosphateIAP(caM,pM,pH){
 if(!(caM>0)||!(pM>0))return 0;
 return caM**3*(pM*phosphateAlpha3(pH))**2}

// ---- light ----------------------------------------------------------------
/** Mean irradiance through a culture (Beer-Lambert). k in m2/g, X in g/L, L in m. */
export function meanIrradiance(I0,k,X,L){
 const aL=k*1000*X*L;
 return aL<1e-9?I0:I0*(1-Math.exp(-aL))/aL}
export function attenuation(k,X){return k*1000*X}

// ---- self test ------------------------------------------------------------
export function selfTest(){
 const near=(a,b,tol)=>a!=null&&Math.abs(a-b)<=tol;
 const t=[
  ['MgSO4·7H2O is 246.47 g/mol',near(molarMass('MgSO4·7H2O'),246.47,0.02)],
  ['CaCl2·2H2O is 147.01 g/mol',near(molarMass('CaCl2·2H2O'),147.01,0.02)],
  ['Co(NO3)2·6H2O is 291.03 g/mol',near(molarMass('Co(NO3)2·6H2O'),291.03,0.05)],
  ['Na2EDTA·2H2O is 372.24 g/mol',near(molarMass('C10H14N2Na2O8·2H2O'),372.24,0.05)],
  ['Unknown element returns null',molarMass('XyNO3')===null],
  ['0.2 M sodium bicarbonate, sealed, is pH 8.34',near(pHClosed(0.2,0.2,false),8.34,0.05)],
  ['Seawater at 400 ppm CO2 is pH 8.0-8.2',(()=>{const p=pHOpen(SEAWATER.alk,4.0e-4,true);return p>7.95&&p<8.2})()],
  ['Raising CO2 lowers pH',pHOpen(0.2,0.05,false)<pHOpen(0.2,4.0e-4,false)],
  ['Phosphate is almost all PO4(3-) above pH 13',phosphateAlpha3(13.5)>0.9],
  ['Phosphate is barely PO4(3-) at pH 7',phosphateAlpha3(7)<1e-5],
  ['Thin clear culture sees full light',near(meanIrradiance(100,0.2,0,0.05),100,0.01)],
  ['Thick culture sees less than a tenth',meanIrradiance(100,0.2,2,0.05)<10]];
 return {pass:t.filter(x=>x[1]).length,total:t.length,rows:t}}
