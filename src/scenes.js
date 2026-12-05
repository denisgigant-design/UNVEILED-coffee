// Scroll timing is separate from decoded frame time. The film keeps every
// sample, with more scroll distance for the exploded view and final shelf.
export function timeline(u) {
  if(u<.35)return u/.35*215/434;
  if(u<.51)return (215+(u-.35)/.16*37)/434;
  return Math.min(1,(252+(u-.51)/.36*182)/434);
}

const parts=[
 ['Precision grind','The paired burrs mill the beans just above the basket.',600,233],
 ['Signature blend','Freshly ground Unveiled coffee gathers in the basket, ready for the tamper.',602,370],
 ['Forged for heat','Copper lines trace the path of hot water from the boiler to the brew head.',830,346],
 ['Ridge engraving','The mountain lines on each Unveiled pouch are engraved into the side panel.',962,424]
];
const ease=t=>{t=Math.max(0,Math.min(t,1));return t*t*(3-2*t)};
export function scenes(stage,products,select,save,saved,imageURL) {
 const make=(tag,css,parent,html='')=>{
   const node=document.createElement(tag);
   node.className=css;node.innerHTML=html;parent.append(node);return node;
 };
 const header=(line,title)=>`<div class="scene-heading"><p>${line}</p><h2>${title}<span>.</span></h2></div>`;
 const machine=make('div','scene anatomy',stage,header('Unveiled · The craft','Inside the ritual')+'<svg aria-hidden="true"></svg>');
 const shelf=make('div','scene shelf',stage,header('Unveiled · The collection','Pick your blend'));
 const caption=make('p','scene-caption',machine,'Select a detail to explore the machine.');
 caption.setAttribute('aria-live','polite');
 const svg=machine.querySelector('svg');
 svg.innerHTML=parts.map(()=>'<g><path/><circle r="7"/><circle r="2.5"/></g>').join('');
 const groups=[...svg.children];
 let selected=-1;
 const labels=parts.map(([name,detail],i)=>{
   const btn=make('button','label',machine,`<small>0${i+1}</small>${name}`);
   btn.setAttribute('aria-pressed','false');
   btn.onclick=()=>{
     selected=selected===i?-1:i;
     labels.forEach((l,j)=>{
       l.setAttribute('aria-pressed',String(j===selected));
       groups[j].classList.toggle('lit',j===selected);
     });
     caption.textContent=selected===-1?'Select a detail to explore the machine.':detail;
   };
   return btn;
 });
 const shelfHint=make('p','scene-caption',shelf,'Select a pouch for a closer look.');
 const dialog=make('dialog','blend-preview',document.body,`
   <button class="dismiss" aria-label="Close preview">×</button>
   <div class="pack-photo"></div>
   <section><p class="eyebrow"></p><h2 id="preview-name"></h2>
   <p class="pack-spec">Whole bean &nbsp; · &nbsp; 250 g</p><p class="pack-story"></p>
   <div class="pack-actions"><button class="primary">View in 3D</button>
   <button class="keep">Save blend</button></div></section>`);
 dialog.setAttribute('aria-labelledby','preview-name');
 const find=s=>dialog.querySelector(s);
 const keep=find('.keep');
 find('.dismiss').onclick=()=>dialog.close();
 dialog.onclose=()=>{if(!document.querySelector('dialog[open]'))document.body.classList.remove('inspecting')};
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
 const hits=products.map((p,i)=>{
   const btn=make('button','shelf-hit',shelf,`<strong><b>+</b>${p.name}</strong>`);
   btn.setAttribute('aria-label','Preview '+p.name);
   btn.setAttribute('aria-haspopup','dialog');
   btn.style.setProperty('--foil',p.color);
   btn.onclick=()=>{
     select(i);
     const img=new Image();
     img.src=imageURL(p.id);img.alt='Unveiled Coffee '+p.name+' pouch';
     find('.pack-photo').replaceChildren(img);
     dialog.style.setProperty('--accent',p.color);
     find('h2').textContent=p.name;
     find('.eyebrow').textContent=p.kicker;
     find('.pack-story').textContent=p.desc;
     const mark=()=>{keep.textContent=saved()===p.id?'Saved ✓':'Save blend'};
     mark();keep.onclick=()=>{save();mark()};
     find('.primary').onclick=()=>{
       dialog.close();document.body.classList.remove('inspecting');
       const carousel=document.querySelector('.carousel');
       carousel.focus({preventScroll:true});
       carousel.scrollIntoView({behavior:'instant',block:'start'});
       const open=document.querySelector('.live .inspect');
       if(open)open.click();
     };
     dialog.showModal();
     document.body.classList.add('inspecting');
   };
   return btn;
 });

 let width,height,normal,mid,craft,end,cy,prev=-1;
 const place=(el,x,y)=>{el.style.left=x+'px';el.style.top=y+'px'};
 function layout(){
   width=stage.clientWidth;height=stage.clientHeight;
   const tall=height>width*1.03 && height>=500;
   const compact=height<530 && !tall;
   stage.classList.toggle('tall',tall);stage.classList.toggle('compact',compact);
   const startHeight=width<=650 && width<=height? 0.65*height:height;
   mid=startHeight/2;normal=Math.max(width/1280,startHeight/720);
   stage.style.setProperty('--screen',normal*1280+'px');
   cy=height*(compact? 0.54:.52);
   craft=tall?Math.min(.95*width/792,(height-291)/640):
              Math.min(width*.91/1280,height*(compact? 0.65:.71)/720);
   end=Math.min(width*.94/938,height*(compact? 0.66:.88)/720);
   const h=height, cx=width/2;
   const labelWidth=Math.min(196,tall? 0.45*width:.22*width);
   const gap=tall?Math.min(52,Math.max(29,(h-630*craft)*.13)):0;
   const top=cy-304*craft-gap, bottom=cy+307*craft+gap;
   parts.forEach(([, ,ax,ay],i)=>{
     const s=i<2?-1:1, up=i%2===0;
     const px=cx+(ax-640)*craft, py=cy+(ay-360)*craft;
     const x=tall?cx+s*(labelWidth*.5+6):cx+s*(width*.47-labelWidth/2);
     const y=tall?(up?top:bottom):cy+(up?-1:1)*.135*h;
     place(labels[i],x,y);labels[i].style.width=labelWidth+'px';
     const from=tall?x:x-s*labelWidth/2;
     const startY=tall?y+(up?22:-22):y;
     const elbow=tall?`${x},${startY+(up?12:-12)}`:`${from+(px-from)*.34},${y}`;
     groups[i].children[0].setAttribute('d',`M${from},${startY} L${elbow} ${px},${py}`);
     for(const c of groups[i].querySelectorAll('circle')){c.setAttribute('cx',px);c.setAttribute('cy',py)}
   });
   const titleY=tall?Math.max(106,(74+top-22)/2):Math.max(105,h*.16);
   place(machine.firstElementChild,cx,titleY);
   place(caption,cx,tall?(bottom+22+h-62)/2:compact?h-29:h*.875);
   const shelfTop=cy-150*end, shelfFoot=cy+199*end;
   place(shelf.firstElementChild,cx,Math.max(110,(72+shelfTop)/2));
   place(shelfHint,cx,(shelfFoot+48+h-70)/2);
   // Keep labels readable in short landscape screens where the video is narrow.
   hits.forEach((button,i)=>{
      place(button,cx+([293,531,767,1003][i]-640)*end,shelfTop);
      button.style.width=(219*end)+'px';
      button.style.height=(349*end)+'px';
   });
   prev=-1;
 }
 layout();
 let latest=0;
 function paint(f){
   latest=f;
   if(prev===f)return;
   if(prev>=0 && (prev<190||prev>277&&prev<374) && (f<190||f>277&&f<374))return;
   prev=f;
   const a=ease((f-190)/25)*ease((277-f)/25), b=ease((f-374)/60);
   const t=a+b, scale=(normal*(1-t)+a*craft+b*end)/normal;
   const style=stage.style;
   style.setProperty('--scene-t',t);
   style.setProperty('--pose',`translate(-50%,-50%) translateY(${mid*(1-t)+cy*t}px) scale(${scale})`);
   const showParts=f>=215&&f<=252, showShelf=f===434;
   for(const [node,shown] of [[machine,showParts],[shelf,showShelf]]){
     node.inert=!shown;node.classList.toggle('visible',shown);
   }
   stage.querySelector('.stage-content').inert=t>.45;
   stage.classList.toggle('focused',t>.45);
 }
 new ResizeObserver(()=>{layout();paint(latest)}).observe(stage);
 paint(0);
 return paint;
}
