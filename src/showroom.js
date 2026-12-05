// Renderer for the four self-contained, indexed, animated glTF 2.0 pouches.
// Positions are in metres. glTF UVs start at the top of each embedded PNG.
const vertex=`
attribute vec3 pos,nor;
attribute vec2 uv;
uniform float aspect,zoom,yaw,bank,pitch;
uniform vec3 placement;
varying vec2 st;
varying vec3 N,P;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
#ifdef SHELF
uniform mat3 orientation;
#endif
vec3 rotateBag(vec3 v){
  #ifdef SHELF
  return orientation*v;
  #else
  v.xz=turn(-yaw)*v.xz;
  v.yz=turn(pitch)*v.yz;
  v.xy=turn(bank)*v.xy;
  return v;
  #endif
}
void main(){
  st=uv;N=rotateBag(nor);
  P=rotateBag(pos)/.23+placement;
  // Orthographic shelf camera keeps the seal and foot on the measured
  // frame edges as the bag rotates. The carousel retains its perspective.
  #ifdef SHELF
    float d=1.;
  #else
    float d=1.-P.z/3.2;
  #endif
  gl_Position=vec4(zoom*vec2(P.x/aspect,P.y),-.25*P.z,d);
}`;
const fragment=`
precision highp float;
varying vec3 N,P;
varying vec2 st;
uniform sampler2D paint,finish;
uniform vec3 accent;
uniform float exposure;
float lobe(vec3 r,vec3 l,float power){
  return pow(max(0.,dot(r,normalize(l))),power);
}
float noise(vec2 p){
 vec3 q=fract(vec3(floor(p).xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z)-.5;
}
void main(){
 vec3 base=texture2D(paint,st).rgb;
 vec2 mr=texture2D(finish,st).gb;
 vec3 n=normalize(N), eye=normalize(vec3(0.,0.,3.2)-P);
 vec3 ray=reflect(-eye,n);
 float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
 float left=lobe(ray,vec3(-1.,.42,.52),4.);
 float right=lobe(ray,vec3(1.,.25,-.08),7.);
 float top=lobe(ray,vec3(-.3,1.,.12),5.);
 float strip=lobe(normalize(vec3(ray.x,.26*ray.y,ray.z)),vec3(-.88,.09,-.45),16.);
 float rim=lobe(ray,vec3(.79,.32,-.75),9.);
 vec3 warm=vec3(1.,.9,.8);
 float grain=noise(st*1980.);
 float fill=.55+.4*max(dot(n,normalize(vec3(-.6,.78,1.))),0.)+.15*n.z;
 vec3 gloss=warm*(.17*left+.21*top+.28*strip)+accent*(.22*right+.34*rim+.22*edge);
 vec3 matte=base*fill+gloss*(1.34-mr.x)*1.45;
 float sweep=.5+.5*sin(ray.x*6.+P.x*4.+P.y*1.2);
 vec3 foil=base*(.74+.61*sweep+.72*left+.5*right)+gloss;
 vec3 rgb=mix(matte,foil,min(1.,mr.y*1.4))+.028*grain;
 // Shelf focus uses a softbox reflection that travels over the folds.
 if(exposure>1.01){
   float gleam=lobe(ray,vec3(-.42,.22,.89),16.);
   rgb+=accent*(.17*gleam+.24*edge)*smoothstep(1.01,1.12,exposure);
 }
 gl_FragColor=vec4(rgb*exposure,1.);
}`;

export function renderer(canvas, shelf=false){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true});
 if(!gl)throw Error('WebGL unavailable');
 const p=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const s=gl.createShader(type);
   gl.shaderSource(s,(shelf?'#define SHELF\n':'')+source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(p,s);gl.deleteShader(s);
 }
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
 const loc=Object.fromEntries(['orientation','aspect','zoom','yaw','bank','pitch','placement','exposure','paint','finish','accent'].map(n=>[n,gl.getUniformLocation(p,n)]));
 gl.uniform1i(loc.paint,0);gl.uniform1i(loc.finish,1);
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 async function map(bytes,material){
   const blob=new Blob([bytes],{type:'image/png'});
   const url=URL.createObjectURL(blob), img=new Image();
   try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
   // Full resolution for the lettering. Smaller reflections map for mobile memory.
   let source=img;
   if(material||shelf){
     source=document.createElement('canvas');
     source.width=source.height=material?512:1024;
     source.getContext('2d').drawImage(img,0,0,source.width,source.height);
   }
   const tex=gl.createTexture();
   gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT),4));
   if(gl.getError())throw Error('Texture allocation failed');
   return tex;
 }
 async function load(id){
   const res=await fetch(new URL('../public/models/'+id+'.glb?v=5',import.meta.url));
   if(!res.ok)throw Error(id+' unavailable');
   const bin=await res.arrayBuffer(), len=new DataView(bin).getUint32(12,true);
   const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bin,20,len)));
   function bytes(i){
     const v=doc.bufferViews[i];
     return new Uint8Array(bin,28+len+v.byteOffset,v.byteLength);
   }
   const textures=[];
   for(const [i,img] of doc.images.entries())textures.push(await map(bytes(img.bufferView),i));
   const mesh=doc.meshes[0].primitives[0];
   function buffer(i,target){
     const b=gl.createBuffer();
     gl.bindBuffer(target,b);gl.bufferData(target,bytes(doc.accessors[i].bufferView),gl.STATIC_DRAW);
     return b;
   }
   const fields=Object.entries({pos:'POSITION',nor:'NORMAL',uv:'TEXCOORD_0'}).map(([name,key])=>
     [gl.getAttribLocation(p,name),buffer(mesh.attributes[key],gl.ARRAY_BUFFER),name==='uv'?2:3]);
   const idx=buffer(mesh.indices,gl.ELEMENT_ARRAY_BUFFER);
   const accent=id==='midnight'?[.68,.85,1]:id==='ember'?[1,.44,.16]:[1,.72,.41];
   // Read the Unveil clip's Y-axis quaternion keys. The keys are evenly spaced.
   const sampler=doc.animations[0].samplers[0];
   const q=bytes(doc.accessors[sampler.output].bufferView);
   const keys=new Float32Array(q.buffer,q.byteOffset,q.byteLength/4);
   const angle=k=>2*Math.atan2(keys[k*4+1],keys[k*4+3]);
   const render=(yaw,pitch,bank,x,z,light,rotation)=>{
     if(shelf)gl.uniformMatrix3fv(loc.orientation,false,rotation);
     fields.forEach(([a,b,n])=>{
       gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(a);
       gl.vertexAttribPointer(a,n,gl.FLOAT,false,0,0);
     });
     textures.forEach((tex,i)=>{
       gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
     });
     gl.uniform3fv(loc.accent,accent);
     gl.uniform1f(loc.yaw,yaw);gl.uniform1f(loc.bank,bank);gl.uniform1f(loc.pitch,pitch);
     gl.uniform1f(loc.exposure,light);gl.uniform3f(loc.placement,x,0,z);
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);
     gl.drawElements(gl.TRIANGLES,doc.accessors[mesh.indices].count,gl.UNSIGNED_SHORT,0);
   };
   if(shelf){
     const v=bytes(doc.accessors[mesh.attributes.POSITION].bufferView);
     render.points=new Float32Array(v.buffer,v.byteOffset,v.byteLength/4).slice();
   }
   render.duration=doc.accessors[sampler.input].max[0]*1000;
   render.angle=t=>{
     const k=t*(keys.length/4-1), a=Math.floor(k);
     return angle(a)+(angle(Math.ceil(k))-angle(a))*(k-a);
   };
   return render;
 }
 function clear(aspect,zoom){
   gl.viewport(0,0,canvas.width,canvas.height);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform1f(loc.aspect,aspect);gl.uniform1f(loc.zoom,zoom);
 }
 return {load,clear};
}

export function showroom(track,products,getActive,select,reduced){
 const host=track.parentElement, hint=host.querySelector('.drag-hint');
 const canvas=document.createElement('canvas');
 canvas.className='pouches';
 canvas.setAttribute('aria-hidden','true');
 const inspect=document.createElement('button');
 inspect.className='inspect';inspect.textContent='360°  ⤢';
 inspect.setAttribute('aria-label','Enlarge and rotate pouch');
 const dialog=document.createElement('dialog');
 dialog.className='viewer';
 dialog.innerHTML='<header><span></span><button aria-label="Close larger view">✕</button></header><div></div><footer><button aria-label="Rotate left">↶</button><button>Front view</button><button aria-label="Rotate right">↷</button></footer>';
 document.body.append(dialog);
 host.append(canvas,inspect);
 const models=[],half=Math.PI/2;
 let gl,active=getActive(),index=active,goal=active,yaw=0,turn=0,pitch=0,tilt=0;
 let request=0,last=0,visible=false,drag=null,halfBag=100,ready=false,version=0;
 let preview=null, started=null, tasks=[];
 function fallback(){
   host.classList.remove('live');
   hint.textContent='Swipe or use the arrows to explore';
   if(dialog.open)dialog.close();
 }
 function schedule(){if(!request&&(visible||dialog.open||preview))request=requestAnimationFrame(draw)}
 function draw(now){
   request=0;
   if(preview?!models[getActive()]:!ready||(!visible&&!dialog.open))return;
   const a=getActive(), big=dialog.open||!!preview;
   if(active!==a){
     let d=(a-active+4)%4;if(d===3)d=-1;
     goal+=d;active=a;turn=yaw=tilt=pitch=0;
   }
   const dt=Math.min(40,now-last||16);last=now;
   function approach(x,to,speed){
     if(reduced.matches||Math.abs(x-to)<.001)return to;
     schedule();return x+(to-x)*(1-Math.exp(-dt/speed));
   }
   index=big?goal:approach(index,goal,125);
   yaw=approach(yaw,turn,drag?30:110);pitch=approach(pitch,tilt,65);
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   const px=Math.min(devicePixelRatio,2.5,1800/Math.max(w,h));
   if(canvas.width!==Math.round(w*px)||canvas.height!==Math.round(h*px)){
     canvas.width=Math.round(w*px);canvas.height=Math.round(h*px);
   }
   const aspect=w/h,zoom=Math.min(1.78,aspect*(big?2.82:1.62));
   if(preview){
     const render=models[a];
     if(started===null)started=now;
     const t=reduced.matches||preview.dataset.state==='still'?1:Math.min(1,(now-started)/render.duration);
     preview.dataset.state=t<1?'turning':'still';
     if(t<1)schedule();
     gl.clear(aspect,zoom);
     render(t===1?0:render.angle(t),0,0,0,0,1);
     return;
   }
   halfBag=zoom*h*.16;
   const spread=Math.min(.86,aspect/zoom*1.15);
   gl.clear(aspect,zoom);
   models.forEach((render,i)=>{
     if(big&&i!==a)return;
     const angle=half*(i-index),z=Math.cos(angle),x=Math.sin(angle);
     if(z<-.96)return;
     render((i===a?yaw:0)-x*.65,i===a?pitch:0,-x*.085,x*spread,(z-1)*1.55,.45+.55*Math.max(0,z));
   });
 }
 function reset(){turn=Math.round(yaw/(4*half))*4*half;tilt=0;schedule()}
 function rotate(n){turn+=n*half*.5;schedule()}
 inspect.onclick=()=>{
   const title=products[getActive()].name+' · 250 g';
   dialog.querySelector('span').textContent=title;
   dialog.setAttribute('aria-label',title+' 360 degree view');
   dialog.querySelector('div').append(canvas);
   dialog.showModal();document.body.classList.add('inspecting');schedule();
 };
 dialog.onclose=()=>{
   document.body.classList.remove('inspecting');host.append(canvas);tilt=0;schedule();
 };
 const [close,left,front,right]=dialog.querySelectorAll('button');
 close.onclick=()=>dialog.close(); left.onclick=()=>rotate(-1);right.onclick=()=>rotate(1);front.onclick=reset;
 dialog.onkeydown=e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();rotate(e.key==='ArrowRight'?1:-1)}
 };
 canvas.onpointerdown=e=>{
   if(preview||drag||e.button!==0)return;
   const x=e.clientX-canvas.getBoundingClientRect().left-canvas.clientWidth*.5;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,side:dialog.open||Math.abs(x)<halfBag?0:Math.sign(x),yaw,tilt};
   canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId||drag.side)return;
   turn=drag.yaw+(e.clientX-drag.x)*Math.PI/(halfBag*1.85);
   if(dialog.open)tilt=Math.max(-1.45,Math.min(1.45,drag.tilt+(e.clientY-drag.y)*.009));
   schedule();
 };
 canvas.onpointerup=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x;
   if(drag.side)select(getActive()+(Math.abs(dx)>35?-Math.sign(dx):drag.side));
   drag=null;schedule();
 };
 canvas.onlostpointercapture=()=>{drag=null};
 canvas.ondblclick=reset;
 function load(i){
   if(tasks[i])return tasks[i];
   const v=version;
   tasks[i]=(async()=>{
     gl??=renderer(canvas);
     const model=await gl.load(products[i].id);
     if(v!==version)return;
     models[i]=model;
     if(products.every((_,j)=>models[j])){
       ready=true;index=goal=active=getActive();
       host.classList.add('live');
       hint.textContent='Drag to rotate · Tap a side pouch to switch';
     }
     schedule();
   })().catch(e=>{
     if(v!==version)return;
     tasks[i]=null;
     if(preview&&getActive()===i)preview.dataset.state='fallback';
     console.warn('Pouch preview:',e);
   });
   return tasks[i];
 }
 function warm(){for(const d of [0,1,3,2])load((getActive()+d)%4)}
 function show(slot){
   preview=slot;started=null;drag=null;turn=yaw=tilt=pitch=0;
   slot.dataset.state='loading';
   slot.append(canvas);
   load(getActive());schedule();
 }
 function hide(){
   preview=null;host.append(canvas);schedule();
 }
 canvas.addEventListener('webglcontextlost',e=>{
   e.preventDefault();version++;tasks=[];models.length=0;ready=false;gl=null;
   if(preview)preview.dataset.state='fallback';
   fallback();
 });
 canvas.addEventListener('webglcontextrestored',warm);
 new ResizeObserver(schedule).observe(canvas);
 new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;
   if(visible)warm();
   schedule();
 },{rootMargin:'600px'}).observe(host);
 return {schedule,warm,show,hide};
}
