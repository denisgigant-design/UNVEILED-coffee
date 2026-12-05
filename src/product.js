import {front,turn,unwind,matrix,span,hitBounds} from './rotation.js?v=9';
import {renderer} from './showroom.js?v=10';
// Concept profiles and demo prices. No checkout or payment service.
export const profiles=[
 ['Medium roast','Cocoa · Hazelnut · Caramel','A round, chocolatey cup with a soft, nutty finish.',14,'Original is imagined as the first blend in the Unveiled collection: a return to the simple pleasure of a well-made cup. Inspired by the quiet ritual of the café, it brings the comfort of cocoa and hazelnut together with a caramel finish. A familiar starting point, made to be rediscovered every day.'],
 ['Light roast','Apricot · Orange blossom · Honey','Floral on the first sip, with bright stone fruit and a honeyed finish.',15,'Dawn takes its inspiration from the first light breaking over the mountains. Its brighter, delicate character is imagined for slow mornings, when the aroma of freshly ground coffee is the first thing to fill the room. A lighter roast lets the floral and fruit notes lead.'],
 ['Medium-dark roast','Toffee · Cinnamon · Cacao','A rich, warming blend with a little spice beneath the sweetness.',15,'Ember is inspired by the final glow of a fire: warm, rich and lingering. Conceived as the more expressive side of Unveiled, it brings together the sweetness of toffee, the warmth of cinnamon and the depth of cacao. A coffee for moments that deserve a little longer.'],
 ['Dark roast','Dark chocolate · Walnut · Molasses','Full-bodied and smooth, with a long, bittersweet finish.',14,'Midnight is the quietest expression of the collection, inspired by a café after the lights have dimmed. A deeper roast and bittersweet notes evoke the stillness of the evening, with the richness of dark chocolate and molasses. A bold cup to savour at your own pace.']
];
export function shelfShop(shelf,products,imageURL){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const heading=shelf.firstElementChild;
 shelf.insertAdjacentHTML('beforeend',`

   <div class="shelf-row" role="group" aria-label="Choose a coffee"></div>
   <div class="shelf-base">
     <div class="shelf-ui">
       <div class="shelf-pagination">
         <button class="blend-arrow" aria-label="Previous blend on shelf"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg></button>
         <div class="shelf-dots"></div>
         <button class="blend-arrow" aria-label="Next blend on shelf"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"/></svg></button>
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
 const poses=boxes.map(()=>({q:front,rest:false,mix:0,lift:0,spin:false,start:null}));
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
 const names=products.map((p,i)=>{
   const b=button(row,p.name,()=>toggle(i));
   b.className='pouch-name';
   b.style.setProperty('--ink',p.color);
   b.innerHTML=`<b aria-hidden="true"></b>${p.name}`;
   return b;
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
 window.addEventListener('storage',e=>{if(e.key==='unveiled-demo'){qty.splice(0,4,...readBasket());update()}});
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
 pagination.querySelectorAll('.blend-arrow')[0].onclick=()=>step(-1);
 pagination.querySelectorAll('.blend-arrow')[1].onclick=()=>step(1);
 function resetRow(){
   const i=active;pick(-1);if(i>=0)bags[i].focus({preventScroll:true});
 }
 function guide(){
   $('.shelf-guide').textContent=active<0?'Tap to unveil':
     models[active]?'Drag to rotate · Tap again to return':'Tap again to return';
 }
 function pick(i){
   if(active>=0)poses[active].spin=false;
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
   for(const set of [dots,bags,names])set.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===active)));
   if(selected){
     Object.assign(poses[i],{spin:true,rest:poses[i].q!==front,start:null});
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
         if(state.rest){
           state.q=unwind(state.q,reduced.matches?Math.PI:dt/96);
           state.rest=state.q!==front;
         }else if(state.spin&&render){
           state.start??=now;
           const t=reduced.matches?1:Math.min(1,(now-state.start)/render.duration);
           state.q=t<1?turn(front,0,render.angle(t)):front;
           state.spin=t<1;
         }
       }
       if(state.rest||state.lift<1||state.mix<1||(state.spin&&render))schedule();
     }else{
       state.lift=approach(state.lift,0,190);
       state.q=unwind(state.q,reduced.matches?Math.PI:dt/84);
       if(!state.lift&&state.q===front)state.mix=approach(state.mix,0,220);
       if(state.mix)schedule();
     }
     const layer=b.firstElementChild, gain=smooth(state.lift);
     layer.style.opacity=smooth(state.mix);
     layer.style.setProperty('--gain',gain);
     if(!render||!state.mix)return;
     const target=layer.lastElementChild;
     if(!dirty&&state.saved===state.q&&state.lit===gain)return;
     if(target.width!==off.width||target.height!==off.height){
       target.width=off.width;target.height=off.height;
     }
     const orientation=matrix(state.q);
     const [x1,y1,x2,y2]=boxes[i];
     const height=(y2-y1)*size*(1+.11*gain);
     // Rotation never changes the pivot or zoom. Overhang is intentional.
     const pos=hitBounds(orientation,render.points,height);
     const x=(x2-x1)*size/2;
     const y=(y2-y1)*size-height/2;
     target.style.cssText=`width:${span*height}px;height:${span*height}px;left:${x}px;top:${y}px`;
     // Keep the protruding part grabbable without blocking the whole square.
     b.style.setProperty('--reach',`${y+pos.top}px ${(x2-x1)*size-x-pos.right}px ${(y2-y1)*size-y-pos.bottom}px ${x+pos.left}px`);
     gl.clear(1,2/span);
     render(0,0,0,0,0,1+.12*gain,orientation);
     const ctx=target.getContext('2d');
     ctx.clearRect(0,0,off.width,off.height);ctx.drawImage(off,0,0);
     state.saved=state.q;state.lit=gain;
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
   const labelBand=short?22:36;
   const room=Math.max(78,h-nav-head-controls-labelBand-gap*3);
   size=Math.min(w*.96/950,room/focus);
   const spare=Math.max(0,room-focus*size);
   heading.style.left='50%';heading.style.top=nav+head/2+spare*.26+'px';
   const foot=nav+head+gap+spare*.47+size*focus;
   const center=foot-199*size;
   row.style.cssText=`top:${foot-size*focus}px;height:${size*focus}px`;
   boxes.forEach(([x1,y1,x2,y2],i)=>{
     const b=bags[i], label=names[i];
     label.style.left=w/2+((x1+x2)/2-640)*size+'px';
     label.style.width=Math.min(w<=600?112:139,(w<=600?207:217)*size)+'px';
     // The pouch ends at source y=559. The timber fascia is below it.
     // Position the entire pill within the fascia, not on the pouch face.
     const pillHeight=Math.min(30,Math.max(14,39*size));
     label.style.top=(focus*size+7*size)+'px';
     label.style.bottom='auto';
     label.style.height=pillHeight+'px';
     label.classList.toggle('tight',size*217<82);
     label.style.fontSize=Math.min(14,Math.max(8,24*size))+'px';
     b.style.left=w/2+(x1-640)*size+'px';
     b.style.width=(x2-x1)*size+'px';
     b.style.height=(y2-y1)*size+'px';
     b.style.bottom=(559-y2)*size+'px';
   });
   base.style.top=foot+labelBand+gap+spare*.12+'px';
   const pixels=Math.min(1080,Math.max(160,Math.round(size*focus*Math.min(2.5,devicePixelRatio))));
   if(off.height!==pixels||off.width!==pixels){
     off.height=pixels;off.width=pixels;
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
       Object.assign(state,{q:front,rest:false,mix:0,lift:0,spin:false});
       bags[i].firstElementChild.style.opacity=0;
     });
   }
 }
 let blockClick=false;
 function begin(e){
   const hit=e.target.closest('button');
   if(e.button!==0)return;
   if(gesture?.rotate&&!gesture.second&&hit===bags[active]&&e.pointerType==='touch'){
     gesture.second={id:e.pointerId,x:e.clientX,y:e.clientY};
     gesture.moved=true;hit.setPointerCapture(e.pointerId);return;
   }
   if(!e.isPrimary||gesture)return;
   blockClick=false;
   const rotate=hit===bags[active]&&!!models[active];
   // Freeze exactly the pose currently visible, including a partial spin.
   if(rotate){poses[active].spin=false;poses[active].rest=false}
   gesture={id:e.pointerId,x:e.clientX,y:e.clientY,index:active,rotate,moved:false};
   (hit||e.currentTarget).setPointerCapture(e.pointerId);
 }
 function move(e){
   const g=gesture;
   if(!g||g.index!==active)return;
   const pt=e.pointerId===g.id?g:e.pointerId===g.second?.id?g.second:null;
   if(!pt)return;
   const dx=e.clientX-pt.x,dy=e.clientY-pt.y;
   if(!g.moved&&(g.rotate?Math.hypot(dx,dy)<4:Math.abs(dx)<6||Math.abs(dy)>Math.abs(dx)))return;
   g.moved=true;
   if(!g.rotate)return;
   const state=poses[active], scale=Math.PI/Math.max(82,size*focus*.55);
   state.mix=1;
   if(g.second){
     // Two fingers twist around the viewing axis.
     const before=Math.atan2(g.y-g.second.y,g.x-g.second.x);
     pt.x=e.clientX;pt.y=e.clientY;
     const after=Math.atan2(g.y-g.second.y,g.x-g.second.x);
     state.q=turn(state.q,0,0,before-after);
   }else{
     state.q=e.shiftKey?turn(state.q,0,0,-dx*scale):turn(state.q,dy*scale,dx*scale);
     pt.x=e.clientX;pt.y=e.clientY;
   }
   schedule();
 }
 function end(e){
   const g=gesture;
   if(!g||(g.id!==e.pointerId&&g.second?.id!==e.pointerId))return;
   blockClick=g.moved;
   if(g.second){
     if(g.id===e.pointerId)Object.assign(g,g.second);
     g.second=null;return;
   }
   const dx=e.clientX-g.x;
   if(e.type==='pointerup'&&blockClick&&!g.rotate&&Math.abs(dx)>Math.min(40,width*.09))step(-Math.sign(dx));
   gesture=null;
 }
 for(const el of [row,pagination,$('.shelf-copy')]){
   el.onpointerdown=begin;el.onpointermove=move;el.onpointerup=end;
   el.onlostpointercapture=el.onpointercancel=end;
   el.addEventListener('click',e=>{
     if(blockClick&&e.detail){e.preventDefault();e.stopPropagation()}
   },true);
 }
 shelf.onkeydown=e=>{
   if(e.key==='Escape'&&!cart.hidden){basket(false);return}
   if(e.key==='Escape'&&active>=0){resetRow();return}
   if(!cart.hidden)return;
   if(active>=0&&e.shiftKey&&e.key.startsWith('Arrow')){
     const state=poses[active],step=Math.PI/8;
     e.preventDefault();state.spin=state.rest=false;
     state.q=turn(state.q,e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0,
       e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0);
     schedule();return;
   }
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault();step(e.key==='ArrowRight'?1:-1);
     for(const set of [bags,dots,names])if(set.includes(e.target))set[active].focus({preventScroll:true});
   }
 };
 pick(-1);
 return {warm,layout,display};
}
