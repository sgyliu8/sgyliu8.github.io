import {surface} from './surface.js'

const $=id=>document.getElementById(id)
const zh=new URLSearchParams(location.search).get('lang')==='zh'
const t=(en,cn)=>zh?cn:en
if(zh){
  document.documentElement.lang='zh-CN'
  document.title='第二束光 · 消失的痕迹 · Yang Liu'
  document.querySelectorAll('[data-zh]').forEach(e=>e.textContent=e.dataset.zh)
  $('home').href='/zh/'
  $('lang').href='./'
  $('lang').textContent='English'
}
const get=async path=>{const r=await fetch(path); if(!r.ok)throw Error(path);return r.json()}
const [cases,model]=await Promise.all([get('photos.json'),get('model.json')]).catch(e=>{
  $('loading').textContent=t('Cannot load data. Please reload.','数据加载失败，请刷新。')
  throw e
})
const cv=$('picture'),g=cv.getContext('2d'),glass=$('glass').getContext('2d')
const art=surface(), cached=new Map(),metric=model.metrics
const num=n=>String(n).padStart(2,'0')
const title=t(['Hairline','Edge chip','Intact'],['细划痕','边缘破损','正常件'])
const labels=t(['Bottom','Lower right','Right','Upper right','Top','Upper left','Left','Lower left','4 bars','+ Ring'],
               ['下','右下','右','右上','上','左上','左','左下','四灯','加环灯'])
const pct=f=>(100*f).toFixed(1)+'%'
const rad=n=>(n-1)*Math.PI/4
let mode,idx=1,d,a,lamp,angle,focus,origin,zoomed=false,compare=false,split=.5,marks=false
let photo,pred,ticket=0, deck,round,phase,score,choice,pin,verdict
const guessing=()=> mode==='game'&&phase!=='reveal'
function load(url){
  if(!cached.has(url)){
    const image=new Image()
    image.src=url
    cached.set(url,image.decode().then(()=>image).catch(e=>{cached.delete(url);throw e}))
    if(cached.size>24)cached.delete(cached.keys().next().value)
  }
  return cached.get(url)
}
function circle(x,y,r,color){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI)
  g.lineWidth=6;g.strokeStyle='#07171999';g.stroke()
  g.lineWidth=2;g.strokeStyle=color;g.stroke()
}
function paint(){
  if(!photo)return
  if(mode==='draw')g.clearRect(0,0,1024,1024)
  const factor=zoomed?4:1
  const px=x=>(x-origin[0])*factor,py=y=>(y-origin[1])*factor
  const frame=image=>g.drawImage(image,px(0),py(0),1024*factor,1024*factor)
  frame(photo)
  if(pred){
    g.save();g.beginPath();g.rect(1024*split,0,1024*(1-split),1024);g.clip()
    frame(pred);g.restore()
    g.fillStyle='#76edd2';g.fillRect(1024*split,0,2,1024)
  }
  const x=px(focus[0]),y=py(focus[1])
  // The loupe always samples before any annotation.
  const r=mode==='draw'?108:88
  const src=pred&&x>=1024*split?pred:photo
  glass.fillStyle='#070d0b';glass.fillRect(0,0,260,260)
  const k=260/(2*r)
  glass.drawImage(src,130-focus[0]*k,130-focus[1]*k,1024*k,1024*k)
  $('caption').textContent=src===pred?t('Predicted detail','预测细节'):t('Inspection loupe','局部放大')
  $('reading').textContent=mode==='draw'?t('HEIGHT FIELD','高度场'):focus.map(Math.round).join(' · ')+' px'
  if(marks&&!guessing()&&mode!=='draw'){
    g.fillStyle='#ffcc72c0'
    for(const [u,v] of d.mask)g.fillRect(px(u),py(v),factor+1,factor+1)
    const [u,v]=a.xy[lamp-1]
    circle(px(u),py(v),21,'#76edd2')
  }
  if(pin&&mode==='game'){
    circle(px(pin[0]),py(pin[1]),15,'#fff')
    g.fillStyle='white';g.fillRect(px(pin[0])-3,py(pin[1])-3,6,6)
  }
  if(mode!=='draw')circle(x,y,Math.min(90,r*factor),'#e9efecab')
}
function turn(n){
  if(mode==='draw'){
    if(n<=8){angle=rad(n);renderArt()}
  }else if(guessing() && phase==='pick'){
    if(n!==5){choice=n;dial();panel()}
  }else if(!guessing()||n===5||n===choice)show(n)
}
const lamps=Array.from({length:10},(_,i)=>{
  const n=i+1,b=document.createElement('button')
  b.textContent=num(n)+(n>8?' '+labels[i]:'')
  b.ariaLabel='I'+num(n)+' '+labels[i]
  if(n<9){
    b.style.left=(50+37*Math.sin(rad(n)))+'%'
    b.style.top=(50+37*Math.cos(rad(n)))+'%'
  }
  $(n<9?'dial':'special').append(b)
  b.onclick=()=>turn(n)
  return b
})
function dial(){
  const draw=mode==='draw', candidate=guessing()&&phase==='pick'&&choice
  const n=draw?Math.round(angle/(Math.PI/4))%8+1:candidate||lamp
  const th=draw?angle:rad(n)
  $('digits').textContent=draw?(Math.round(th*180/Math.PI)%360)+'°':num(n)
  $('lampName').textContent=candidate?t('Preview ID','待选灯号'):draw?t('Azimuth','方位角'):labels[n-1]
  $('face').style.setProperty('--x',n>8?'50%':(50+46*Math.sin(th))+'%')
  $('face').style.setProperty('--y',n>8?'50%':(50+46*Math.cos(th))+'%')
  $('special').hidden=draw
  lamps.forEach((b,i)=>{
    b.classList.toggle('on',n===i+1)
    b.ariaPressed=String(n===i+1)
    b.disabled=guessing()&&(phase==='locate'?![5,choice].includes(i+1):i===4)
    b.classList.toggle('suggest',marks&&!draw&&i+1===a.lamp)
  })
}
const box=$('dial')
function spin(e){
  const b=box.getBoundingClientRect()
  const x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
  if(Math.hypot(x,y)<15)return
  const th=(Math.atan2(x,y)+2*Math.PI)%(2*Math.PI)
  if(mode==='draw'){angle=th;renderArt()}
  else{
    const n=Math.round(th*4/Math.PI)%8+1
    if(n!==(guessing()&&phase==='pick'?choice:lamp))turn(n)
  }
}
box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);spin(e)}
box.onpointermove=e=>{if(box.hasPointerCapture(e.pointerId))spin(e)}

function reset(i){
  idx=i;d=cases[i];a=model.gallery[i]
  focus=guessing()?[512,512]:d.focus
  origin=[0,0];zoomed=false;pin=choice=undefined;pinned=focus
  marks=compare=false;split=.5
  if(mode==='draw'){
    focus=[477,509];angle=rad(7);ticket++
    $('selection').textContent=t('Draw on the surface. Drag the dial through 360°.','在金属板上划几笔，然后拖动灯盘转一圈。')
    $('flip').hidden=$('zoom').hidden=true
    $('status').textContent=t('SIMULATION  /  BRUSHED METAL','物理模拟  /  拉丝金属')
    $('note').textContent=t('Drag to etch a shallow groove','按住拖动，刻出浅槽')
    $('story').textContent=t('Try lighting along a groove, then across it. The two walls tilt away from each other and catch different highlights.','先顺着凹槽打光，再横过来。两侧槽壁倾斜方向相反，接住高光的那一侧会改变。')
    $('panel').innerHTML='<label>'+t('Surface roughness','表面粗糙度')+' <input id="rough" type="range" min="21" max="68" value="39"></label><div class="row"><button id="clear">'+t('Blank surface','清屏')+'</button><button id="sample">'+t('Restore pattern','恢复图案')+'</button></div>'
    $('rough').oninput=renderArt
    $('clear').onclick=()=>{art.reset(false);renderArt()}
    $('sample').onclick=()=>{art.reset(true);renderArt()}
    renderArt()
  }else show(guessing()?5:[7,8,5][idx])
}
function enter(m){
  mode=m
  for(const b of $('tabs').children){b.classList.toggle('on',b.dataset.mode===m);b.ariaPressed=String(b.dataset.mode===m)}
  cv.classList.toggle('etch',m==='draw')
  cv.ariaLabel=m==='draw'?t('Draw a groove','绘制凹槽'):t('Move loupe with arrow keys. Enter places a marker.','方向键移动放大镜，回车落点。')
  if(m==='game'){
    deck=[0,1,2]
    for(let i=2;i>0;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
    score=0;round=0;phase='pick';reset(deck[0])
  }else reset(idx)
}
for(const b of $('tabs').children)b.onclick=()=>enter(b.dataset.mode)
function renderArt(){
  photo=art.image(angle,Number($('rough').value)/100);pred=null
  $('loading').hidden=true;dial();paint()
}
async function show(n){
  const id=++ticket
  lamp=n;photo=pred=null
  const both=compare&&n!==5
  $('status').textContent='A120 · I'+num(n)+'  /  '+(both?t('PHOTO  │  PREDICTION','实拍  │  预测'):t('RECORDED','实拍'))
  $('zoom').hidden=false;zoomLabel()
  const prompt=phase==='locate'&&guessing()
  $('note').textContent=prompt?t('Tap to mark · arrows + Enter','点图落标 · 方向键 + 回车'):t('Point to inspect · tap to pin','移动查看 · 点图固定')
  const bright=[7,8,10][idx],dim=[1,3,5][idx]
  const other=prompt?(n===5?choice:5):(n===bright?dim:bright)
  $('flip').hidden=guessing()&&!prompt
  $('flip').textContent=(prompt||idx===2?t('Switch','换灯'):n===bright?t('Fade','变暗'):t('Reveal','照亮'))+' · I'+num(other)
  $('flip').onclick=()=>show(other)
  $('selection').innerHTML=mode==='game'?('<b>'+t('Round','第')+' '+(round+1)+' / 3 &nbsp; · &nbsp; '+t('Score','得分')+' '+score+'</b>'):'<div class="row">'+title.map((s,i)=>'<button aria-pressed="'+(i===idx)+'">'+s+'</button>').join('')+'</div>'
  $('selection').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>reset(i))
  dial();panel();story()
  g.clearRect(0,0,1024,1024);glass.clearRect(0,0,260,260)
  $('loading').hidden=false;$('loading').textContent=t('Loading I','载入 I')+num(n)+'…'
  try{
    const path='img/'+idx+'/'
    const pair=await Promise.all([load(path+n+'.webp'),both?load(path+'p'+n+'.webp'):null])
    if(id!==ticket)return
    ;[photo,pred]=pair
    $('loading').hidden=true
    paint();panel()
    if(!guessing()&&!navigator.connection?.saveData){
      for(const j of n<=8?[other,n%8+1,(n+6)%8+1]:[other])load(path+j+'.webp').catch(()=>{})
    }
  }catch{
    if(id===ticket){
      $('loading').textContent=''
      button($('loading'),t('Retry image','重试载入'),()=>show(n))
    }
  }
}
function zoomLabel(){$('zoom').textContent=zoomed?t('Full view','返回全图'):t('4× here','局部 4×')}
function zoomAt(on){
  zoomed=on
  origin=on?focus.map(v=>Math.max(0,Math.min(768,v-128))):[0,0]
  zoomLabel();paint()
}
$('zoom').onclick=()=>zoomAt(!zoomed)
function move(e){
  const b=cv.getBoundingClientRect()
  focus=[e.clientX-b.left,e.clientY-b.top].map((v,i)=>Math.max(0,Math.min(1023,origin[i]+v/b.width*(zoomed?256:1024))))
}
let pinned,from
cv.onpointerdown=e=>{
  if(!photo)return
  move(e)
  if(mode==='draw'){cv.setPointerCapture(e.pointerId);from=focus;art.line(from,focus);renderArt();return}
  pinned=focus
  if(guessing()&&phase==='locate'){pin=focus;panel()}
  paint()
}
cv.onpointermove=e=>{
  if(!photo)return
  move(e)
  if(mode==='draw'&&cv.hasPointerCapture(e.pointerId)){art.line(from,focus);from=focus;renderArt()}
  else paint()
}
cv.onpointerleave=()=>{if(pinned&&mode!=='draw'){focus=pinned;paint()}}
cv.onkeydown=e=>{
  const shift={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(!shift&&e.key!=='Enter')return
  e.preventDefault()
  const previous=focus
  if(shift)focus=focus.map((v,i)=>Math.max(origin[i],Math.min(origin[i]+(zoomed?255:1023),v+(zoomed?2:8)*shift[i])))
  if(mode==='draw'&&e.shiftKey){art.line(previous,focus);renderArt();return}
  if(guessing()&&phase==='locate'&&!shift){pin=focus;panel()}
  pinned=focus;paint()
}
function button(el,text,action,main=false){
  const b=document.createElement('button')
  b.textContent=text;b.onclick=action
  if(main)b.className='cta'
  el.append(b);return b
}
function panel(){
  const box=$('panel')
  box.innerHTML='<div class="row"></div><div class="sub"></div>'
  const [row,desc]=box.children
  if(guessing()){
    if(phase==='pick'){
      button(row,t('Lock second light','确认第二盏灯')+(choice?' · I'+num(choice):''),()=>{
        phase='locate';show(choice)
      },true).disabled=!choice||!photo
      desc.textContent=t('1 / 2 · Starting at I05. Choose one more preset on the dial. You can see it only after locking.','1 / 2 · 起始为 I05。选一个新灯号，锁定后才能看到第二张实拍。')
    }else{
      button(row,t('Submit point','提交位置'),()=>judge(true),true).disabled=!pin||!photo
      button(row,t('No mark','没有痕迹'),()=>judge(false)).disabled=!photo
      button(row,t('Unsure','证据不足'),()=>judge(null)).disabled=!photo
      desc.textContent=t('2 / 2 · Switch between both lights. Tap the suspected mark, or choose No mark.','2 / 2 · 可以在两盏灯之间切换。点出痕迹所在处，或选「没有痕迹」。')
    }
    return
  }
  if(mode==='game'){
    button(row,round<2?t('Next piece','下一件'):t('Play again','再玩一次'),()=>{
      if(round===2)return enter('game')
      phase='pick';reset(deck[++round])
    },true)
  }
  button(row,t('Compare AI','对比 AI'),()=>{
    compare=!compare;marks=false
    if(compare)split=(focus[0]-origin[0])/(zoomed?256:1024)
    show(compare&&lamp===5?a.lamp:lamp)
  }).ariaPressed=String(compare)
  button(row,t('Mask & AI peak','标注与 AI 峰值'),()=>{
    marks=!marks;compare=false;show(lamp)
  }).ariaPressed=String(marks)
  button(row,t('AI light','AI 选灯')+' · I'+num(a.lamp),()=>{
    marks=true;compare=false;show(a.lamp)
  })
  if(compare&&lamp!==5){
    desc.innerHTML='<label>'+t('Slide between the photo and the offline prediction from I05. Check what disappears.','滑动分界线。右侧是仅凭 I05 预计算的图，留意哪些细节消失了。')+'<input id="wipe" type="range" min="0" max="100"></label>'
    $('wipe').value=split*100;$('wipe').oninput=e=>{split=e.target.value/100;paint()}
  }else if(marks){
    desc.innerHTML='<b class="gold">'+t('Gold','金色')+'</b> '+t('· shared reference mask','· 该视角共用标注')+' &nbsp; <b style="color:var(--aqua)">◯</b> '+t('AI peak, even below threshold.','AI 响应峰值，也显示低于阈值的峰。')
    if(d.mask.length) desc.append(' '+t('Peak to mask','峰值到标注')+' '+Math.round(a.distance[lamp-1])+' px.')
    if(lamp===a.lamp)desc.append(' '+(a.peak[lamp-1]>metric.methods.learned.threshold?t('Alarm.','已报警。'):t('No alarm.','未报警。')))
  }else desc.textContent=compare?t('I05 is the input. Pick another light to compare.','I05 是输入图，换盏灯即可对比。'):t('Drag around the dial or tap a light. Each step shows another photograph.','沿灯盘拖动或点灯号，每档切换一张真实照片。')
}
function judge(located){
  if(!located)pin=null
  const hit=located?d.mask.some(([x,y])=>Math.hypot(pin[0]-x,pin[1]-y)<=12):located===false&&!d.mask.length
  if(hit)score++
  const i=a.lamp-1,fired=a.peak[i]>metric.methods.learned.threshold
  const ai=!d.mask.length?!fired:(fired&&a.distance[i]<=12)
  verdict=t('You','你')+' I'+num(choice)+' '+(hit?'✓':located===null?t('(pass)','（跳过）'):'✕')+'  ·  AI I'+num(a.lamp)+' '+(ai?'✓':'✕')+' '+(fired?t('(flagged)','（报警）'):t('(no alarm)','（未报警）'))
  phase='reveal';marks=true;focus=pinned=d.focus;origin=[0,0];zoomed=false
  show(choice)
}
function story(){
  const root=$('story')
  if(guessing()){
    root.textContent=t('Three shuffled pieces. Earn a point for finding a mark within 12 native pixels of the reference mask, or correctly calling an intact piece.','三件样品顺序随机。落点距标注区域不超过 12 个原图像素，或正确判断为正常件，就得一分。')
    return
  }
  root.innerHTML='<div><h3></h3><p class="sub"></p></div><div class="bars"></div>'
  const sentence=t(['Try I07, then I01. Follow the thin diagonal seam.','Switch I08 to I03. Watch the bright spot on the left edge go dark.','The edge still glints, even on an intact piece.'],
    ['先选 I07 再选 I01，留意中间那道细斜痕。','从 I08 切到 I03，看左侧边沿的白点怎样变暗。','正常件的边缘也会闪光。'])
  root.querySelector('h3').textContent=mode==='game'?verdict+' · '+title[idx]:sentence[idx]
  const vv=d.contrast[lamp-1],sg=v=>v>0?'+'+v:v
  const ch=d.mask.length?t('Brightness vs nearby pixels ','与两侧像素的亮度差 ')+sg(vv)+' / 255 · '+t('Gold is brighter, teal darker.','金色偏亮，青色偏暗。'):t('No reference mark.','没有缺陷标注。')
  const flag=model.flags?.[d.id]?.[lamp-1]
  const tag=typeof flag==='boolean'?' M²AD · '+(flag?t('detectable','标为可检测'):t('undetectable','标为不可检测')):''
  const est=d.estimate?.[lamp-1]
  const estimate=Number.isFinite(est)?' AI · '+sg(est)+' / 255.':''
  root.querySelector('p').textContent=ch+(compare?estimate+t(' Predictions may erase the mark.',' 模型可能抹去痕迹。'):tag)
  const high=Math.max(...d.contrast.map(Math.abs))
  d.contrast.forEach((value,i)=>{
    const b=button(root.lastChild,'',()=>{focus=pinned=d.focus;zoomAt(zoomed);show(i+1)})
    b.innerHTML='<span style="height:'+Math.round(44*Math.abs(value)/high)+'px"></span>'+num(i+1)
    b.title='I'+num(i+1)+'  ΔY '+sg(value)
    b.classList.toggle('negative',value<0)
    b.classList.toggle('on',i+1===lamp)
  })
}
function findings(){
  const {visible:n,good,out_of_view,methods:{learned:l,fixed:f},reconstruction:r}=metric
  const hits=m=>Math.round(m.exact_hit*n)+' / '+n
  const byte=x=>(x*255).toFixed(1)
  const url='https://huggingface.co/sgyliu8/second-light/'
  const conclusion=metric.ci95[0]>0?t('The learned choice gained strict hits on this split.','本次测试中，学习选灯提高了严格命中率。'):t('We found no clear advantage to letting the model choose the light.','在这组测试中，没有证据表明让模型选灯更好。')
  const card=(x,y,z)=>'<div>'+x+'<b>'+y+'</b><span class="sub">'+z+'</span></div>'
  $('method').innerHTML='<div class="mono">M²AD &nbsp; × &nbsp; DINOv2 &nbsp; / &nbsp; '+model.arm.toUpperCase()+'</div><h2>'+
   t('Can a model find the mark?','模型找得准吗？')+'</h2><p>'+conclusion+' '+t('This is an optics experiment. Do not use predictions for inspection.','这是一个光照实验。请勿用预测图做检测或验收。')+'</p><div class="cards">'+
   card(t('Model · strict hits','学习选灯 · 严格命中'),hits(l),t('False alarms on intact pieces ','正常件误报 ')+Math.round(good*l.fpr)+' / '+good)+
   card(t('Fixed light','固定选灯')+' I'+num(metric.fixed),hits(f),t('False alarms on intact pieces ','正常件误报 ')+Math.round(good*f.fpr)+' / '+good)+
   card(t('Mean error inside marks','标注区平均绝对误差'),byte(r.render_mark_mae)+' / 255',t('Copy I05 instead','照搬 I05 的误差')+' · '+byte(r.copy_mark_mae)+' / 255')+'</div>'+
   '<details><summary>'+t('How it works & where it fails','实验方法与局限')+'</summary><p>'+
   t('We trained on Colab with 20 real intact metal holders and simulated marks. Ten separate holders were used for validation. The model predicts other presets and ranks the next light from I05 alone. A separate head locates a peak using I05 and the new photograph. All AI results on this page are precomputed.','训练在 Colab 上完成，使用 20 个真实正常件和合成痕迹，另留 10 件验证。模型仅凭 I05 预测其他灯下的图像并推荐第二盏灯。定位头读取 I05 和新灯的实拍图。网页中的 AI 结果均已预计算。')+'</p><p>'+
   t('The three playable cases are excluded from scoring. A strict hit requires an alarm above a validation threshold and a peak inside the A120 mask. The mask is shared across lights and does not describe visibility in each photo.','三个可玩样品不参与统计。严格命中须超过验证集阈值，且响应峰值落在 A120 标注区域内。同一视角的标注跨灯共用，不能据此判定各灯下是否可见。')+' '+
   t(out_of_view+' additional defective pieces have no mark in this view. Learned and fixed macro pixel AP are ', '另有 '+out_of_view+' 个异常件在该视角没有标注区域。学习与固定选灯的平均像素 AP 分别为 ')+pct(l.macro_pixel_ap)+' / '+pct(f.macro_pixel_ap)+'.</p><p>'+
   t('Bar heights show absolute differences in display luminance between the mask and two shifted copies (±12 px for the hairline, ±28 px for the chip). The dark background can affect edge measurements. The dial depicts discrete rig settings. Only Etch a mark uses continuous lighting, with an approximate GGX highlight on a synthetic height field.','柱高是实拍标注区域与左右平移区域间的平均亮度差绝对值。划痕平移 ±12 像素，破损 ±28 像素，边缘读数受背景影响。灯盘示意离散灯组。只有「刻一道痕」支持连续光照，用合成高度场和近似 GGX 高光绘制。')+
   '</p></details><p><a href="'+url+'tree/'+model.revision+'">'+t('Model card, code & test data ↗','模型说明、代码与测试记录 ↗')+'</a> &nbsp; <a href="'+url+'resolve/'+model.revision+'/second_light.safetensors?download=true">'+t('Download task weights ↓','下载任务权重 ↓')+'</a></p>'
  $('credit').textContent=t('Photographs and masks from M²AD (Cao, Cheng et al.). Lossless WebP, derived overlays.','实拍与标注来自 M²AD（Cao、Cheng 等）。无损 WebP 转码，叠加图层为衍生展示。')
}
findings()
enter('explore')
