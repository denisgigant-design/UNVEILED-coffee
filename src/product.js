// Concept profiles and demo prices. No checkout or payment service.
const profiles=[
 ['Medium roast','Cocoa · Hazelnut · Caramel','A round, chocolatey cup with a soft, nutty finish.',14],
 ['Light roast','Apricot · Orange blossom · Honey','Floral on the first sip, with bright stone fruit and a honeyed finish.',15],
 ['Medium-dark roast','Toffee · Cinnamon · Cacao','A rich, warming blend with a little spice beneath the sweetness.',15],
 ['Dark roast','Dark chocolate · Walnut · Molasses','Full-bodied and smooth, with a long, bittersweet finish.',14]
];
export function productDialog(products,select,save,saved,imageURL,viewer){
  const dialog=document.createElement('dialog');
  dialog.className='blend-preview';
  dialog.setAttribute('aria-labelledby','preview-name');
  dialog.innerHTML=`
    <button autofocus class="dismiss" aria-label="Close preview">×</button>
    <div class="pack-model"><img alt=""><span class="load-status" role="status"></span></div>
    <section>
      <p class="edition"></p>
      <h2 id="preview-name"></h2>
      <p class="roast"></p>
      <div class="profile"><p class="tasting"></p><p class="storyline"></p></div>
      <button class="buy"></button>
      <div class="actions"><button class="keep"></button><button class="cart-toggle"></button></div>
      <p class="demo" role="status"></p>
    </section>`;
  const basket=document.createElement('dialog');
  basket.className='basket';
  basket.setAttribute('aria-label','Demo basket');
  basket.innerHTML='<button class="dismiss" autofocus aria-label="Close basket">×</button><h2>Basket</h2><div></div><p class="total" aria-live="polite"></p><p class="demo">Demo only · No orders or payments</p>';
  document.body.append(dialog,basket);
  const find=s=>dialog.querySelector(s),slot=find('.pack-model');
  let qty=[0,0,0,0],opener;
  try{
    const stored=JSON.parse(sessionStorage.getItem('unveiled-demo'));
    if(Array.isArray(stored)&&stored.length===4&&stored.every(n=>Number.isInteger(n)&&n>=0&&n<=99))qty=stored;
  }catch{}
  const rows=products.map((p,i)=>{
    const row=document.createElement('article');
    row.innerHTML=`<div><strong>${p.name}</strong><br>250 g · €${profiles[i][3]}</div><button aria-label="Remove one ${p.name}">−</button><output></output><button aria-label="Add one ${p.name}">+</button>`;
    row.querySelector('button').onclick=()=>{qty[i]--;update();if(!qty[i])basket.querySelector('button').focus()};
    row.lastElementChild.onclick=()=>{qty[i]++;update()};
    basket.querySelector('div').append(row);
    return row;
  });
  function update(){
    try{sessionStorage.setItem('unveiled-demo',JSON.stringify(qty))}catch{}
    rows.forEach((r,i)=>{
      r.hidden=!qty[i];r.querySelector('output').value=qty[i];
      r.lastElementChild.disabled=qty[i]>=99;
    });
    const count=qty.reduce((a,b)=>a+b,0);
    find('.cart-toggle').textContent='Basket ('+count+')';
    basket.querySelector('.total').textContent=count?
      'Subtotal · €'+qty.reduce((sum,n,j)=>sum+n*profiles[j][3],0):'Your basket is empty.';
  }
  find('.cart-toggle').onclick=()=>basket.showModal();
  basket.querySelector('.dismiss').onclick=()=>basket.close();
  find('.dismiss').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    if(dialog.open)return;
    viewer.hide();
    document.body.classList.remove('inspecting');
    opener.focus({preventScroll:true});
  };
  // A missing graphics context never prevents reading or closing the preview.
  new MutationObserver(()=>{
    const state=slot.dataset.state;
    const msg=state==='fallback'?'Still preview · 3D unavailable':state==='loading'?'Loading 3D…':'';
    if(find('.load-status').textContent!==msg)find('.load-status').textContent=msg;
  }).observe(slot,{attributeFilter:['data-state']});

  return (i,button)=>{
    opener=button;
    const p=products[i], [roast,notes,desc,price]=profiles[i];
    select(i);
    dialog.dataset.blend=p.id;
    dialog.style.setProperty('--accent',p.color);
    basket.style.setProperty('--accent',p.color);
    find('img').src=imageURL(p.id+'-cut');
    find('img').alt=p.name+' coffee pouch';
    find('h2').textContent=p.name;
    find('.edition').textContent='0'+(i+1)+'  /  04     ·     '+p.kicker;
    find('.roast').textContent=roast+' · Whole bean · 250 g';
    find('.tasting').textContent=notes;
    find('.storyline').textContent=desc;
    find('.buy').textContent='Add to demo basket   ·   €'+price;
    find('.demo').textContent='Sample profile & price · No payment';
    find('.buy').onclick=()=>{
      if(qty[i]<99){qty[i]++;update();find('.demo').textContent=p.name+' added · '+qty[i]+' in demo basket'}
      else find('.demo').textContent='Basket limit reached for this blend';
    };
    const mark=()=>find('.keep').textContent=saved()===p.id?'Saved ✓':'Save blend';
    find('.keep').onclick=()=>{save();mark()};
    mark();update();
    document.body.classList.add('inspecting');
    dialog.showModal();dialog.scrollTop=0;
    viewer.show(slot);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const a=button.getBoundingClientRect(), b=dialog.getBoundingClientRect();
      const x=a.left+a.width/2-b.left-b.width/2, y=a.top+a.height/2-b.top-b.height/2;
      dialog.animate([{opacity:0,transform:`translate(${x}px,${y}px) scale(.42)`},{opacity:1,transform:'none'}],
        {duration:420,easing:'cubic-bezier(.16,1,.3,1)'});
    }
  };
}
