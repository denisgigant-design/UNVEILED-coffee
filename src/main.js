import {scenes,timeline} from './scenes.js?v=5';
import {showroom} from "./showroom.js?v=5";
import {scrollFilm} from './film.js?v=4';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const stage=$('.stage'),journey=$('.journey'),video=$('#film'),poster=$('#poster');const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width: 768px), (hover: none)');const images=['entrance','film-inside','film-machine','film-ritual','film-shelf'];const chapters=['The entrance','Inside the café','The craft','The ritual','The collection'];const beatNodes=$$('.beat-copy');let lastBeat=-1,progress=0;
const imageURL=n=>new URL(`../public/img/${n}.webp${n.endsWith('-cut')?'?v=5':''}`,import.meta.url).href;
const fill=$('#progress-fill'), nav=$('.nav');
let paintScene;
const seek=scrollFilm(stage,video,reduced,(p,enabled,drawn)=>{
  progress=p;
  $('#skip-film').firstChild.nodeValue=p>.99?'Browse carousel ':'Skip to shelf ';
  const b=p<.16?0:p<.33?1:p<.64?2:p<.84?3:4;
  if(b!==lastBeat){
    lastBeat=b;
    stage.dataset.beat=b;
    beatNodes.forEach((n,i)=>{
      n.classList.toggle('active',i===b);
      n.inert=i!==b;
    });
    $('#chapter-label').textContent=chapters[b];
  }
  let f=enabled?drawn:(p>.99?434:(p>=215/434&&p<=252/434?231:0));
  // Frame 434 is also stored as a still. Keep its hotspots usable while a
  // mobile decoder catches up or a film segment is unavailable.
  const shelfStill=enabled&&p>=.999&&drawn!==434;
  stage.classList.toggle('shelf-still',shelfStill);
  if(shelfStill)f=434;
  if(!enabled||shelfStill){
    const shot=imageURL(f===231?'focus-1':f===434?'focus-2':images[b]);
    if(poster.src!==shot)poster.src=shot;
  }
  paintScene?.(Math.max(0,f));
  fill.style.transform=`scaleX(${p})`;
});
let span=1;
function update(){
  seek(timeline(clamp(window.scrollY/span,0,1)));
  nav.classList.toggle('solid',window.scrollY>span+80);
}
function measure(){span=Math.max(1,journey.offsetHeight-stage.offsetHeight);update()}
addEventListener('scroll',update,{passive:true});
addEventListener('resize',measure);
measure();
$('#skip-film').onclick=()=>$(progress>.99?'#collection':'#shelf').scrollIntoView({behavior:reduced.matches?'auto':'smooth'});const menu=$('.menu-toggle');menu.onclick=()=>{const open=$('.nav').classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close menu':'Open menu')};$$('.nav nav a').forEach(a=>a.onclick=()=>{ $('.nav').classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu')});
// Transparent, inexpensive live atmosphere; soft amber motes drift upward and respond to scroll.
const canvas=$('#atmos'),ctx=canvas.getContext('2d');let cw=0,ch=0,dpr=1,motes=[],px=0,py=0,velocity=0,lastScroll=window.scrollY;function resize(){dpr=Math.min(devicePixelRatio,1.5);cw=stage.clientWidth;ch=stage.clientHeight;canvas.width=cw*dpr;canvas.height=ch*dpr;ctx?.setTransform(dpr,0,0,dpr,0,0);motes=Array.from({length:mobile.matches?22:48},()=>({x:Math.random()*cw,y:Math.random()*ch,r:Math.random()*1.7+.35,s:Math.random()*17+5,a:Math.random()*.38+.08,w:Math.random()*6.28}))}resize();addEventListener('resize',resize);addEventListener('pointermove',e=>{px=(e.clientX/innerWidth-.5)*12;py=(e.clientY/innerHeight-.5)*8},{passive:true});let lt=0;function draw(t){requestAnimationFrame(draw);if(!ctx||mobile.matches||document.hidden||reduced.matches||window.scrollY>span+ch)return;const dt=Math.min(.05,(t-lt)/1000||.016);lt=t;velocity=velocity*.92+Math.min(3,Math.abs(window.scrollY-lastScroll)*.03)*.08;lastScroll=window.scrollY;ctx.clearRect(0,0,cw,ch);for(const p of motes){p.y-=p.s*dt*(1+velocity);p.x+=Math.sin(t*.0004+p.w)*dt*6;if(p.y< -10){p.y=ch+10;p.x=Math.random()*cw}ctx.beginPath();ctx.fillStyle=`rgba(240,166,77,${p.a*(.7+.3*Math.sin(t*.001+p.w))})`;ctx.arc(p.x+px,p.y+py,p.r,0,Math.PI*2);ctx.fill()}}requestAnimationFrame(draw);
const products=[{name:'Original',id:'original',kicker:'The signature',desc:'The starting point of Unveiled. A timeless design in matte black and gold.',color:'#caa66e'},{name:'Dawn',id:'dawn',kicker:'The beginning',desc:'A golden sunrise over fine mountain ridges on matte black.',color:'#ffce76'},{name:'Ember',id:'ember',kicker:'The glow',desc:'A black pouch marked by vivid copper-orange ridges, inspired by the last glow of a fire.',color:'#ed7e25'},{name:'Midnight',id:'midnight',kicker:'The stillness',desc:'Deep matte black and cool silver lines. A quiet expression of the Unveiled collection.',color:'#a4b8c5'}];let active=0,chosen='';const track=$('#bag-track'),dots=$('#dots'),index=$('#collection-index');products.forEach((p,i)=>{let bag=document.createElement('img');bag.src=imageURL(p.id+'-cut');bag.alt=p.name+' Unveiled Coffee 250 g pouch';bag.className='bag';bag.draggable=false;bag.addEventListener('click',()=>setBlend(i));track.append(bag);let dot=document.createElement('button');dot.setAttribute('aria-label','Show '+p.name);dot.onclick=()=>setBlend(i);dots.append(dot);let tab=document.createElement('button');tab.innerHTML=`<b style="--swatch:${p.color}"></b>${p.name}`;tab.onclick=()=>setBlend(i);index.append(tab)});
const viewer=showroom(track,products,()=>active,setBlend,reduced);
function setBlend(i){viewer.schedule();active=(i+products.length)%products.length;const p=products[active];$('#product-number').textContent=String(active+1).padStart(2,'0');$('#blend-kicker').textContent=p.kicker;$('#blend-name').textContent=p.name;$('#blend-description').textContent=p.desc;$('#selection').textContent=chosen===p.id?'Saved to your selection.':'';$('#select-blend').firstChild.textContent=chosen===p.id?'Saved blend ':'Save this blend ';[...track.children].forEach((el,k)=>{let diff=(k-active+4)%4;if(diff===3)diff=-1;const side=diff===2;el.classList.toggle('current',diff===0);el.classList.toggle('neighbor',Math.abs(diff)===1);el.style.setProperty('--x',`${diff*87}%`);el.style.setProperty('--scale',diff===0?1:.68);el.style.setProperty('--ry',`${diff*-26}deg`);el.style.setProperty('--rz',`${diff*8}deg`);el.style.setProperty('--opacity',side?0:diff===0?1:.42);el.setAttribute('aria-hidden',String(diff!==0));});[dots,index].forEach(group=>[...group.children].forEach((el,k)=>{el.classList.toggle('active',k===active);el.setAttribute('aria-pressed',String(k===active))}));}
$('#prev').onclick=()=>setBlend(active-1);$('#next').onclick=()=>setBlend(active+1);$('.carousel').addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setBlend(active+(e.key==='ArrowRight'?1:-1))}});let startX=0,startY=0;track.addEventListener('pointerdown',e=>{startX=e.clientX;startY=e.clientY});track.addEventListener('pointerup',e=>{const dx=e.clientX-startX,dy=e.clientY-startY;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))setBlend(active+(dx<0?1:-1))});track.addEventListener('pointermove',e=>{if(mobile.matches||reduced.matches)return;const r=track.getBoundingClientRect();track.style.setProperty('--tilt-y',`${clamp((e.clientX-r.left)/r.width-.5,-.5,.5)*14}deg`);track.style.setProperty('--tilt-x',`${clamp(.5-(e.clientY-r.top)/r.height,-.5,.5)*12}deg`)});track.addEventListener('pointerleave',()=>{track.style.setProperty('--tilt-x','0deg');track.style.setProperty('--tilt-y','0deg')});try{chosen=localStorage.getItem('unveiled-blend')||''}catch{}$('#select-blend').onclick=()=>{chosen=products[active].id;try{localStorage.setItem('unveiled-blend',chosen)}catch{}setBlend(active);$('#selection').textContent='Saved to your selection on this device. No order has been placed.'};setBlend(0);window.__unveiled={get progress(){return progress},get activeBlend(){return products[active].name},video};


paintScene=scenes(stage,products,setBlend,()=>$("#select-blend").click(),()=>chosen,imageURL,viewer);
