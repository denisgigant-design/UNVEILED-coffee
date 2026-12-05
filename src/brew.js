// Interactive recipe targets. Espresso ratio is dry coffee : beverage yield;
// filter/immersion ratio is dry coffee : added brew water.
const methods={
 espresso:{title:'ESPRESSO',dose:[14,22,18],ratio:[1.5,3,.1,2],kind:'espresso',result:'IN-CUP YIELD',grind:'Fine',temp:'92–94 °C',time:'25–30 s',note:'A concentrated, silky starting point. Adjust the grind to suit your coffee and machine.'},
 filter:{title:'POUR OVER',dose:[12,35,20],ratio:[14,18,.5,16],kind:'water',result:'BREW WATER',grind:'Medium-fine',temp:'92–96 °C',time:'2:30–4 min',note:'A clean, aromatic cup. Pour slowly and adjust grind or water to find your preferred balance.'},
 press:{title:'FRENCH PRESS',dose:[15,60,30],ratio:[12,18,.5,15],kind:'water',result:'BREW WATER',grind:'Coarse',temp:'92–96 °C',time:'4 min',note:'A fuller, textured cup. Let the grounds steep before pressing gently and serving.'}
};
export function initBrewLab(root){
 if(!root)return;
 const $=s=>root.querySelector(s), dose=$('#brew-dose'), ratio=$('#brew-ratio'), buttons=[...root.querySelectorAll('[data-method]')];
 const round=n=>Number(n.toFixed(1)).toString();
 let active='espresso';
 const memories=Object.fromEntries(Object.entries(methods).map(([k,v])=>[k,[v.dose[2],v.ratio[3]]]));
 const ticks=$('#brew-ticks'),ns='http://www.w3.org/2000/svg';
 for(let i=0;i<=54;i++){
   const a=(135+i*5)*Math.PI/180,r=i%6===0?135:139;
   const line=document.createElementNS(ns,'line');
   for(const [k,v] of Object.entries({x1:160+r*Math.cos(a),y1:160+r*Math.sin(a),x2:160+145*Math.cos(a),y2:160+145*Math.sin(a),stroke:i%6===0?'#d9b78699':'#d9b78636','stroke-width':i%6===0?1.5:1}))line.setAttribute(k,v);
   ticks.append(line);
 }
 function range(el,min,max,step,value){el.min=min;el.max=max;el.step=step;el.value=value}
 function number(id,value){$(id).replaceChildren(document.createTextNode(round(value)),Object.assign(document.createElement('span'),{textContent:' g'}))}
 function update(){
   const d=Number(dose.value),r=Number(ratio.value),p=(r-Number(ratio.min))/(Number(ratio.max)-Number(ratio.min));
   memories[active]=[d,r];
   $('#brew-dose-label').textContent=round(d)+' g';
   $('#brew-ratio-label').textContent='1:'+round(r);
   $('#brew-ratio-readout').textContent='1:'+round(r);
   number('#brew-result',d*r);number('#brew-dose-result',d);
   $('#brew-arc').setAttribute('stroke-dasharray',(523.08*Math.max(.015,p)).toFixed(2)+' 697.44');
   for(const el of [dose,ratio])el.style.setProperty('--fill',((Number(el.value)-Number(el.min))/(Number(el.max)-Number(el.min))*100)+'%');
 }
 function select(key){
   active=key;const v=methods[key],[d,r]=memories[key];
   range(dose,v.dose[0],v.dose[1],1,d);range(ratio,v.ratio[0],v.ratio[1],v.ratio[2],r);
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.method===key));
   $('#brew-dose-min').textContent=v.dose[0]+' g';$('#brew-dose-max').textContent=v.dose[1]+' g';
   $('#brew-ratio-min').textContent='1:'+v.ratio[0];$('#brew-ratio-max').textContent='1:'+v.ratio[1];
   for(const [id,value] of Object.entries({'brew-dial-method':v.title,'brew-ratio-kind':v.kind,'brew-result-label':v.result,'brew-grind':v.grind,'brew-temp':v.temp,'brew-time':v.time,'brew-note':v.note}))$('#'+id).textContent=value;
   update();
 }
 buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.method)));
 dose.addEventListener('input',update);ratio.addEventListener('input',update);
 select(active);
}
