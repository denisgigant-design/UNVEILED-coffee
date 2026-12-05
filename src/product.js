import {renderer} from './showroom.js?v=7';
// Concept profiles and demo prices. No checkout or payment service.
const profiles=[
 ['Medium roast','Cocoa · Hazelnut · Caramel','A round, chocolatey cup with a soft, nutty finish.',14],
 ['Light roast','Apricot · Orange blossom · Honey','Floral on the first sip, with bright stone fruit and a honeyed finish.',15],
 ['Medium-dark roast','Toffee · Cinnamon · Cacao','A rich, warming blend with a little spice beneath the sweetness.',15],
 ['Dark roast','Dark chocolate · Walnut · Molasses','Full-bodied and smooth, with a long, bittersweet finish.',14]
];
export function shelfShop(shelf,products,imageURL){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const heading=shelf.firstElementChild;
 shelf.insertAdjacentHTML('beforeend',`

   <div class="shelf-row" role="group" aria-label="Choose a coffee"></div>
   <div class="shelf-base">
     <div class="shelf-ui">
       <div class="shelf-pagination">
         <button class="replay" aria-label="Spin selected coffee 360 degrees">↻ 360°</button>
         <button aria-label="Previous blend on shelf">←</button>
         <div class="shelf-dots"></div>
         <button aria-label="Next blend on shelf">→</button>
         <button class="reset-row" aria-label="Show all blends">Show all</button>
       </div>
       <div class="shelf-offer">
         <div class="shelf-copy" aria-live="polite" aria-atomic="true">
           <h3></h3><p class="roast"></p><p class="notes"></p>
         </div>
         <div class="shelf-purchase">
           <button class="add-shelf"></button>
           <button class="cart-shelf" aria-expanded="false" aria-controls="shelf-cart"></button>
           <p class="demo" role="status"></p>
         </div>
       </div>
     </div>
     <section hidden id="shelf-cart" aria-label="Demo basket">
       <div class="cart-summary"><strong>Demo basket</strong><output></output><button aria-label="Close basket">×</button></div>
       <div class="cart-rows"></div>
     </section>
   </div>`);
 heading.insertAdjacentHTML('beforeend','<div class="shelf-guide"></div>');
 const $=s=>shelf.querySelector(s);
 const row=$('.shelf-row'), base=$('.shelf-base'), ui=$('.shelf-ui'), cart=$('#shelf-cart');
 const qty=readBasket(), off=document.createElement('canvas'), models=[];
 let active=-1, shown=false, ready=false, generation=0;
 // Edges in the 1280 × 720 source. The camera settles in samples 432–434.
 // Bounds are per pouch rather than evenly spaced columns.
 const boxes=[[186,212,400,559],[425,212,637,559],[661,212,873,559],[897,211,1108,558]];
 const poses=boxes.map(()=>({angle:0,mix:0,lift:0,spin:false,start:null}));
 let frame=0, gesture=null, dirty=true, size=0, width=0, focus=0, gl;
 function readBasket(){
   try{
     const a=JSON.parse(sessionStorage.getItem('unveiled-demo'));
     if(Array.isArray(a)&&a.length===4&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=99))return a;
   }catch{}
   return [0,0,0,0];
 }
 function button(parent,label,action){
   const b=document.createElement('button');b.setAttribute('aria-label',label);
   parent.append(b);b.onclick=action;return b;
 }
 const bags=products.map((p,i)=>{
   const b=button(row,'Select '+p.name,()=>toggle(i));
   b.className='shelf-model';b.style.setProperty('--ink',p.color);
   b.innerHTML=`<span class="pose"><img alt="" draggable="false" src="${imageURL(p.id+'-cut')}"><canvas aria-hidden="true"></canvas></span>`;
   return b;
 });
 const dots=products.map((p,i)=>button($('.shelf-dots'),'Go to '+p.name,()=>toggle(i)));
 dots.forEach((b,i)=>{
   b.innerHTML=`<span>${products[i].name}</span>`;
   b.style.setProperty('--ink',products[i].color);
 });
 const rows=products.map((p,i)=>{
   const r=document.createElement('div');
   r.innerHTML=`<span>${p.name} · €${profiles[i][3]}</span>`;
   button(r,'Remove one '+p.name,()=>{qty[i]--;update();if(!qty[i])$('.cart-summary button').focus({preventScroll:true})}).textContent='−';
   r.append(document.createElement('output'));
   button(r,'Add one '+p.name,()=>{qty[i]++;update()}).textContent='+';
   $('.cart-rows').append(r);return r;
 });
 function update(){
   const count=qty.reduce((a,b)=>a+b,0);
   const sum=qty.reduce((a,n,i)=>a+n*profiles[i][3],0);
   rows.forEach((r,i)=>{
     r.hidden=qty[i]===0;r.querySelector('output').value=qty[i];
     r.lastChild.disabled=qty[i]>=99;
   });
   $('.cart-summary output').value=count?'Subtotal · €'+sum:'Empty';
   $('.cart-shelf').textContent='Basket ('+count+')';
   $('.add-shelf').disabled=qty[active]>=99;
   try{sessionStorage.setItem('unveiled-demo',JSON.stringify(qty))}catch{}
 }
 function rise(el){
   el.getAnimations().forEach(a=>a.cancel());
   if(shown&&!reduced.matches)el.animate([
    {opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}
   ],{duration:380,easing:'cubic-bezier(.19,.72,.22,1)'});
 }
 function basket(open,moveFocus=true){
   if(!open)$('.demo').textContent='Demo price & tasting notes · No payments';
   cart.hidden=!open;ui.inert=open;ui.style.visibility=open?'hidden':'';
   $('.cart-shelf').setAttribute('aria-expanded',String(open));
   if(moveFocus)$(open?'.cart-summary button':'.cart-shelf').focus({preventScroll:true});
   rise(open?cart:ui);
 }
 $('.cart-shelf').onclick=()=>basket(true);
 $('.cart-summary button').onclick=()=>basket(false);
 $('.add-shelf').onclick=()=>{
   if(qty[active]<99)qty[active]++;
   update();
   $('.demo').textContent=products[active].name+' added · '+qty[active]+' in demo basket';
 };
 const pagination=$('.shelf-pagination');
 function step(dir){pick(active<0?(dir>0?0:3):(active+dir+4)%4)}
 function toggle(i){pick(i===active?-1:i)}
 pagination.children[1].onclick=()=>step(-1);
 pagination.children[3].onclick=()=>step(1);
 $('.reset-row').onclick=()=>{
   const i=active;pick(-1);bags[i].focus({preventScroll:true});
 };
 $('.replay').onclick=()=>{
   const state=poses[active];
   state.spin=true;state.manual=true;state.start=null;refresh();
 };
 function guide(){
   $('.replay').disabled=!models[active];
   $('.shelf-guide').textContent=active<0?'Choose a pouch for a 360° spin':
     models[active]?'Drag to turn · Tap again to show all':'Tap again to show all';
 }
 function pick(i){
   if(active>=0){
     const old=poses[active];
     old.spin=false;
     old.angle=Math.atan2(Math.sin(old.angle),Math.cos(old.angle));
   }
   active=i;
   if(!cart.hidden)basket(false,false);
   const selected=i>=0;
   // Reserve the offer's space even when hidden, keeping the camera fixed.
   const p=products[Math.max(i,0)],[roast,notes,,price]=profiles[Math.max(i,0)];
   shelf.style.setProperty('--accent',p.color);
   shelf.dataset.blend=selected?p.id:'all';
   $('.shelf-offer').inert=!selected;
   $('h3').textContent=p.name;
   $('.roast').textContent=roast+' · Whole bean · 250 g';
   $('.notes').textContent=notes;
   $('.add-shelf').textContent='€'+price+'   ·   Add to basket';
   $('.demo').textContent='Demo price & tasting notes · No payments';
   for(const set of [dots,bags])set.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===active)));
   if(selected){
     Object.assign(poses[i],{spin:true,manual:false,start:null});
     rise($('.shelf-offer'));
   }
   update();guide();refresh();
 }
 // Keep the actual frame in every unselected slot. Dissolve to a fitted
 // front before spinning. On return, ease back to the front before fading.
 let last=0;
 function refresh(){dirty=true;schedule()}
 function schedule(){if(!frame&&shown)frame=requestAnimationFrame(draw)}
 function draw(now){
   frame=0;
   if(!shown||!size)return;
   const dt=Math.min(34,now-last);
   last=now;
   function approach(value,goal,ms){
     if(reduced.matches||Math.abs(goal-value)<=dt/ms)return goal;
     return value+Math.sign(goal-value)*dt/ms;
   }
   const smooth=x=>x*x*(3-2*x);
   bags.forEach((b,i)=>{
     const state=poses[i], on=i===active, render=models[i];
     if(!on&&!state.mix)return;
     if(on){
       state.mix=approach(state.mix,1,230);
       if(state.mix===1){
         state.lift=approach(state.lift,1,360);
         if(state.spin&&render){
           if(state.start===null){
             state.start=now;
             state.from=Math.atan2(Math.sin(state.angle),Math.cos(state.angle));
           }
           const t=reduced.matches&&!state.manual?1:Math.min(1,(now-state.start)/render.duration);
           state.angle=t<1?state.from+(1-state.from/(2*Math.PI))*render.angle(t):0;
           state.spin=t<1;
         }
       }
       if(state.lift<1||state.mix<1||(state.spin&&render))schedule();
     }else{
       state.lift=approach(state.lift,0,190);
       state.angle=approach(state.angle,0,84);
       if(!state.lift&&!state.angle)state.mix=approach(state.mix,0,220);
       if(state.mix)schedule();
     }
     const layer=b.firstElementChild, gain=smooth(state.lift);
     layer.style.opacity=smooth(state.mix);
     layer.style.setProperty('--gain',gain);
     if(!render||!state.mix)return;
     const target=layer.lastElementChild;
     if(!dirty&&state.saved===state.angle&&state.lit===gain)return;
     if(target.width!==off.width||target.height!==off.height){
       target.width=off.width;target.height=off.height;
     }
     gl.clear(.68,1.96);
     render(state.angle,0,0,0,0,1+.12*gain);
     const ctx=target.getContext('2d');
     ctx.clearRect(0,0,off.width,off.height);ctx.drawImage(off,0,0);
     state.saved=state.angle;state.lit=gain;
     b.classList.add('rendered');
   });
   dirty=false;
 }
 async function warm(){
   if(ready)return;
   ready=true;
   const g=generation;
   try{gl=renderer(off,true)}catch{return}
   await Promise.all(products.map(async(p,i)=>{
     try{
       const model=await gl.load(p.id);
       if(g!==generation)return;
       models[i]=model;guide();refresh();
     }catch{ /* Each pouch retains its matching still if a download fails. */ }
   }));
 }
 off.addEventListener('webglcontextlost',e=>{
   e.preventDefault();generation++;models.length=0;
   bags.forEach(b=>b.classList.remove('rendered'));guide();
 });
 off.addEventListener('webglcontextrestored',()=>{ready=false;warm()});
 function layout(w,h){
   width=w;
   const short=h<=550 && w>h;
   const nav=short?54:h<680?69:84;
   focus=409;
   const head=heading.offsetHeight, controls=base.offsetHeight;
   const gap=short?3:10;
   const room=Math.max(78,h-nav-head-controls-gap*3);
   size=Math.min(w*.96/950,room/(focus+45));
   const spare=Math.max(0,room-(focus+45)*size);
   heading.style.left='50%';heading.style.top=nav+head/2+spare*.26+'px';
   const foot=nav+head+gap+spare*.47+size*focus;
   const center=foot-199*size;
   row.style.cssText=`top:${foot-size*focus}px;height:${size*focus}px`;
   boxes.forEach(([x1,y1,x2,y2],i)=>{
     const b=bags[i];
     b.style.left=w/2+(x1-640)*size+'px';
     b.style.width=(x2-x1)*size+'px';
     b.style.height=(y2-y1)*size+'px';
     b.style.bottom=(559-y2)*size+'px';
   });
   base.style.top=foot+45*size+gap+spare*.12+'px';
   const pixels=Math.min(1080,Math.max(160,Math.round(size*focus*Math.min(2.5,devicePixelRatio))));
   if(off.height!==pixels||off.width!==Math.round(.68*pixels)){
     off.height=pixels;off.width=Math.round(.68*pixels);
   }
   refresh();
   return [size,center];
 }
 function display(show){
   if(shown===show)return;
   shown=show;
   if(show){warm();refresh();rise(ui)}
   else{
     gesture=null;cancelAnimationFrame(frame);frame=0;
     pick(-1);
     poses.forEach((state,i)=>{
       Object.assign(state,{angle:0,mix:0,lift:0,spin:false});
       bags[i].firstElementChild.style.opacity=0;
     });
   }
 }
 let blockClick=false;
 function begin(e){
   if(!e.isPrimary||e.button!==0||gesture)return;
   blockClick=false;
   const hit=e.target.closest('button');
   gesture={id:e.pointerId,x:e.clientX,y:e.clientY,from:poses[active]?.angle,index:active,rotate:hit===bags[active]&&!!models[active],moved:false};
   (hit||e.currentTarget).setPointerCapture(e.pointerId);
 }
 function move(e){
   if(gesture?.id!==e.pointerId)return;
   const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
   if(!gesture.moved&&(Math.abs(dx)<6||Math.abs(dy)>Math.abs(dx)))return;
   gesture.moved=true;
   if(gesture.rotate&&gesture.index===active){
     const state=poses[active];
     state.spin=false;state.mix=1;
     state.angle=gesture.from+Math.PI*dx/Math.max(82,size*focus*.55);
     schedule();
   }
 }
 function end(e){
   if(gesture?.id!==e.pointerId)return;
   const dx=e.clientX-gesture.x;
   blockClick=gesture.moved;
   if(blockClick&&!gesture.rotate&&Math.abs(dx)>Math.min(40,width*.09))step(-Math.sign(dx));
   gesture=null;
 }
 for(const el of [row,pagination,$('.shelf-copy')]){
   el.onpointerdown=begin;el.onpointermove=move;el.onpointerup=end;
   el.onlostpointercapture=el.onpointercancel=e=>{if(gesture?.id===e.pointerId)gesture=null};
   el.addEventListener('click',e=>{
     if(blockClick&&e.detail){e.preventDefault();e.stopPropagation();blockClick=false}
   },true);
 }
 shelf.onkeydown=e=>{
   if(e.key==='Escape'&&!cart.hidden){basket(false);return}
   if(e.key==='Escape'&&active>=0){$('.reset-row').click();return}
   if(!cart.hidden)return;
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault();step(e.key==='ArrowRight'?1:-1);
     for(const set of [bags,dots])if(set.includes(e.target))set[active].focus({preventScroll:true});
   }
 };
 pick(-1);
 return {warm,layout,display};
}
