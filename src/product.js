import {renderer} from './showroom.js?v=6';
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
   <div class="shelf-wood" aria-hidden="true"></div>
   <div class="shelf-row" role="group" aria-label="Choose a coffee"></div>
   <div class="shelf-base">
     <div class="shelf-ui">
       <div class="shelf-pagination">
         <button aria-label="Previous blend on shelf">←</button>
         <div class="shelf-dots"></div>
         <button aria-label="Next blend on shelf">→</button>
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
 let active=0, shown=false, go=true, start=null, yaw=0, ready=false, generation=0;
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
   const b=button(row,'Select '+p.name,()=>pick(i));
   b.className='shelf-model';b.style.setProperty('--ink',p.color);
   b.innerHTML=`<img alt="" draggable="false" src="${imageURL(p.id+'-cut')}"><canvas aria-hidden="true"></canvas>`;
   return b;
 });
 const dots=products.map((p,i)=>button($('.shelf-dots'),'Go to '+p.name,()=>pick(i)));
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
 pagination.firstElementChild.onclick=()=>pick(active-1);
 pagination.lastElementChild.onclick=()=>pick(active+1);
 function guide(){
   $('.shelf-guide').textContent=models[active]?'Drag the lit pouch to turn · Swipe to browse':'Tap a pouch or swipe to browse';
 }
 function pick(i){
   active=(i+4)%4;
   if(!cart.hidden)basket(false,false);
   const p=products[active],[roast,notes,,price]=profiles[active];
   shelf.style.setProperty('--accent',p.color);
   shelf.dataset.blend=p.id;
   $('h3').textContent=p.name;
   $('.roast').textContent=roast+' · Whole bean · 250 g';
   $('.notes').textContent=notes;
   $('.add-shelf').textContent='€'+price+'   ·   Add to basket';
   $('.demo').textContent='Demo price & tasting notes · No payments';
   for(const set of [dots,bags])set.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===active)));
   update();guide();rise($('.shelf-offer'));
   go=true;start=null;yaw=0;arrange();refresh();
 }
 // All pouches share one small WebGL context. Copy only changed poses to the
 // shelf. This leaves the original carousel canvas and its controls independent.
 function refresh(){dirty=true;schedule()}
 function schedule(){if(!frame&&shown)frame=requestAnimationFrame(draw)}
 function draw(now){
   frame=0;
   if(!shown||!size)return;
   const render=models[active];
   if(go&&render){
     if(start===null)start=now;
     const t=reduced.matches?1:Math.min(1,(now-start)/render.duration);
     yaw=t<1?render.angle(t):0;
     go=t<1;
     if(go)schedule();
   }
   bags.forEach((b,i)=>{
     if(!models[i]||(!dirty&&i!==active))return;
     const target=b.lastElementChild;
     if(target.width!==off.width||target.height!==off.height){
       target.width=off.width;target.height=off.height;
     }
     gl.clear(off.width/off.height,1.8);
     models[i](i===active?yaw:0,0,0,0,0,i===active?1.12:.89);
     const ctx=target.getContext('2d');
     ctx.clearRect(0,0,off.width,off.height);ctx.drawImage(off,0,0);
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
 function arrange(){
   if(!size)return;
   const small=(924-focus*.63)/3;
   let cursor=-462;
   bags.forEach((b,i)=>{
     const span=i===active?focus*.63:small;
     const h=i===active?focus:Math.min(327,small*1.59);
     b.style.width=size*focus*.68+'px';
     b.style.height=size*focus+'px';
     // Anchor the printed pouch's foot to the lit wood, allowing for
     // transparent padding inside the camera viewport.
     b.style.transform=`translateX(calc(-50% + ${size*(cursor+span/2)}px)) scale(${h/focus})`;
     cursor+=span;
   });
 }
 function layout(w,h){
   width=w;
   const short=h<=550 && w>h;
   const nav=short?54:h<680?69:84;
   focus=w<h?514:428;
   const head=heading.offsetHeight, controls=base.offsetHeight;
   const gap=short?3:10;
   const room=Math.max(78,h-nav-head-controls-gap*3);
   size=Math.min(w*.96/950,room/(focus+45));
   const spare=Math.max(0,room-(focus+45)*size);
   heading.style.left='50%';heading.style.top=nav+head/2+spare*.26+'px';
   const foot=nav+head+gap+spare*.47+size*focus;
   const center=foot-199*size;
   const wood=$('.shelf-wood');
   wood.style.cssText=`top:${foot-359*size}px;width:${1020*size}px;height:${362*size}px`;
   row.style.cssText=`top:${foot-size*focus}px;height:${size*focus}px`;
   base.style.top=foot+45*size+gap+spare*.12+'px';
   arrange();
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
   else{gesture=null;cancelAnimationFrame(frame);frame=0;}
 }
 let blockClick=false;
 function begin(e){
   if(!e.isPrimary||e.button!==0||gesture)return;
   blockClick=false;
   const hit=e.target.closest('button');
   gesture={id:e.pointerId,x:e.clientX,y:e.clientY,from:yaw,rotate:hit===bags[active]&&!!models[active],moved:false};
   (hit||e.currentTarget).setPointerCapture(e.pointerId);
 }
 function move(e){
   if(gesture?.id!==e.pointerId)return;
   const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
   if(!gesture.moved&&(Math.abs(dx)<6||Math.abs(dy)>Math.abs(dx)))return;
   gesture.moved=true;
   if(gesture.rotate){
     go=false;
     yaw=gesture.from+Math.PI*dx/Math.max(82,size*focus*.55);
     schedule();
   }
 }
 function end(e){
   if(gesture?.id!==e.pointerId)return;
   const dx=e.clientX-gesture.x;
   blockClick=gesture.moved;
   if(blockClick&&!gesture.rotate&&Math.abs(dx)>Math.min(40,width*.09))pick(active-Math.sign(dx));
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
   if(!cart.hidden)return;
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault();pick(active+(e.key==='ArrowRight'?1:-1));
     for(const set of [bags,dots])if(set.includes(e.target))set[active].focus({preventScroll:true});
   }
 };
 pick(0);
 return {warm,layout,display};
}
