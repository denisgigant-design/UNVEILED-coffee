// Every sample in this MP4 is a separate H.264 keyframe. Decode only
// the desired sample, even when scrolling backwards across a cut.
import { offsets, description } from './samples.js';

export function scrollFilm(stage, video, reduced, onProgress) {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage-media motion';
  canvas.width=1280; canvas.height=720;
  canvas.setAttribute('aria-hidden','true');
  video.after(canvas);
  const ctx=canvas.getContext('2d',{alpha:false});
  const status=document.createElement('button');
  status.className='film-status';
  stage.append(status);
  const size=1800000, count=offsets.length-1;
  const data=new Uint8Array(offsets[count]);
  const parts=Array(Math.ceil(data.length/size)).fill(0);
  let enabled=false, started=false, native=false, decoder, busy=false;
  let target=0, position=0, frame=0, drawn=-1, raf=0, last=0, watchdog;
  let failed=false, serial=0;

  function message(label='',click=null){
    status.hidden=!label; status.disabled=!click;
    status.textContent=label; status.onclick=click;
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(tick)}
  function done(i){
    clearTimeout(watchdog);
    drawn=i; busy=false;
    stage.dataset.frame=i;
    if(enabled){
      stage.classList.add(native?'video-ready':'decode-ready');
      if(!failed)message();
    }
    schedule();
  }
  function useNative(){
    if(native)return;
    native=true;
    if(decoder?.state==='configured')decoder.close();
    clearTimeout(watchdog);
    busy=false; drawn=-1;
    schedule();
  }
  video.onloadeddata=schedule;
  video.onseeked=()=>{
    stage.classList.remove('decode-ready');
    done(Math.round((video.currentTime-.01)*24));
  };
  video.onerror=()=>{
    busy=false; failed=true;
    if(enabled)message('Retry film ↻',()=>{failed=false;video.load();schedule()});
  };
  function fetchMore(){
    if(!enabled || failed)return;
    const near=Math.floor(offsets[frame]/size);
    while(parts.filter(p=>p===1).length<3){
      let i=-1;
      parts.forEach((s,j)=>{
        if(!s && (i<0 || Math.abs(j-near)<Math.abs(i-near)))i=j;
      });
      if(i<0)return;
      parts[i]=1;
      const url=new URL('../public/film.part'+String(i).padStart(2,'0'),import.meta.url);
      fetch(url).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(b=>{
        if(b.byteLength!==Math.min(size,data.length-size*i))throw Error();
        data.set(new Uint8Array(b),size*i);
        parts[i]=2;
        fetchMore(); schedule();
      }).catch(()=>{
        parts[i]=0; failed=true;
        if(enabled)message('Retry film ↻',()=>{failed=false;enable()});
      });
    }
  }
  function enable(){
    enabled=true;failed=false;
    message('Loading film…');
    if(!started){
      started=true;
      try{
        if(!ctx || !window.VideoDecoder)throw Error();
        decoder=new VideoDecoder({
          output: f=>{
            try{
              if(!native){ctx.drawImage(f,0,0);done(inFlight)}
            }catch{useNative()}finally{f.close()}
          }, error:useNative
        });
        decoder.configure({codec:'avc1.64101f',description:new Uint8Array(description),
          codedWidth:1280,codedHeight:720,optimizeForLatency:true});
      }catch{useNative()}
    }
    fetchMore();schedule();
  }
  let inFlight=0;
  function tick(t){
    raf=0;
    const dt=Math.min(48,t-last||16);
    last=t;
    position=enabled?position+(target-position)*(1-Math.exp(-dt/90)):target;
    if(Math.abs(target-position)<.28)position=target;
    else schedule();
    frame=Math.round(position);
    onProgress(position/(count-1),enabled);
    if(!enabled || busy)return;
    if(frame===drawn){
      stage.classList.add(native?'video-ready':'decode-ready');
      if(!failed)message();
      return;
    }
    if(native){
      if(!video.src && parts.every(p=>p===2)){
        video.preload='auto'; video.muted=true;
        video.src=URL.createObjectURL(new Blob([data],{type:'video/mp4'}));
        video.load();
      }
      if(video.readyState<2 || video.seeking || video.error)return;
      busy=true;video.currentTime=frame/24+.01;
      return;
    }
    const lo=offsets[frame], hi=offsets[frame+1];
    if(parts[Math.floor(lo/size)]!==2 || parts[Math.floor((hi-1)/size)]!==2){
      if(!failed)message('Loading film…');
      return;
    }
    try{
      inFlight=frame; busy=true;
      decoder.decode(new EncodedVideoChunk({
        type:'key', timestamp:++serial*41667, data:data.subarray(lo,hi)
      }));
      // Some hardware decoders buffer even IDR frames. Release a stalled
      // frame, switching to the native inline player on repeated stalls.
      watchdog=setTimeout(useNative,drawn<0?1500:500);
    }catch{useNative()}
  }
  function preference(){
    if(!reduced.matches){enable();return}
    enabled=false;
    stage.classList.remove('decode-ready','video-ready');
    message('Enable scroll film',enable);
    schedule();
  }
  reduced.addEventListener('change',preference);
  preference();
  return p=>{target=p*(count-1);schedule()};
}
