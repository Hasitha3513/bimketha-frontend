// Ceylon Reserve · all product IDs, languages, prices, saved items and checkout come from the existing shop.
const reserveIds=site.tour.map(SiteModel.idx)
const tourCustom=(i,k)=>i!==[0,6,7,10][k]||P[i].img!==('media/'+(i+2)+'.jpeg')||P[i].custom
const reserveLabel = () => custom(site.tourTitle,t('Tasting tour','රස චාරිකාව','சுவைப் பயணம்'))
const reserveName = () => t('Ceylon Reserve','ලක් රස එකතුව','இலங்கைத் தேர்வு')
const exploreLabel = () => t('Shop the collection','එකතුව බලන්න','தொகுப்பைக் காண்க')
const arrowArt = '<svg viewBox="0 0 32 18" aria-hidden="true"><path d="M1 9H30M23 2l7 7-7 7"/></svg>'
const rLine = '<svg viewBox="0 0 102 14" aria-hidden="true"><path d="M1 7H78M78 7l8-3 8 3-8 3Z"/><circle cx="99" cy="7" r="1"/></svg>'
const reserveKicker = text => `<div class="rkicker">${rLine}<span>${text}</span>${rLine}</div>`
const reserveJourney = () => t('Scroll to explore','පහළට යන්න','கீழே நகர்த்தவும்')
function reserveHeader(){
 const n=N(),langs=names.map((s,i)=>b(s+(lang===i?icon('check'):''),'switchLang('+i+')',lang===i?'active':'')).join('')
 const select=pop(icon('globe')+['EN','සිං','தமி'][lang],'language',langs,'lang')
 const shelf=pop(n[1],'shopping',b(all(),'shop()')+giftEntry()+b(trioName(),'builder()')+C.map((c,i)=>b(tr(c),'shop('+i+')')).join(''))
 $('header').innerHTML=`<div class="wrap">
 ${b(icon('menu'),'menu()','burger',t('Menu','මෙනුව','பட்டி'))}
 ${logo}
 <nav>${shelf}${b(reserveLabel(),'toTaste(0)')}${giftEntry('gnav')}${b(n[2],'movie()')}</nav>
 <div class="tools"><button id="quickMute" onclick="soundscape()" hidden></button>${giftTools()}${select}<i class="sep"></i>${b(icon('search'),'searchBox()','',n[5])}${b(icon('user'),'account()','acc',n[6])}${b(icon('bag')+'<span id="count" class="badge">'+count()+'</span>','cart()','',n[7])}</div>
 </div><i id="rProgress"></i>`
}
function reserveMenu(){
 show(N()[0],`<div class="list">${giftEntry()}${b(N()[0],'home()')}${b(all(),'shop()')}${b(reserveLabel(),'toTaste(0)')}${b(trioName(),'builder()')}${b(wish(),'saved()')}${['movie()','outlets()','partners()','searchBox()','account()','cart()'].map((a,i)=>b(N()[i+2],a)).join('')}</div>`)
}
function reserveHero(){
 window.BimViews.hero({lang,site,products:P,photo:artSrc,journey:reserveJourney(),price:i=>money(Flash.unit(i)),
  shop:()=>storeGo(safeAction(site.heroAction)),open:detail,tour:()=>tourEnabled()?toTaste(0):shop(),sound:soundscape})
 renderSound()
}
const tasteTitles = () => [
 t('Ceylon <em>Black Tea</em>','ලංකා <em>කළු තේ</em>','இலங்கைக் <em>கறுப்புத் தேயிலை</em>'),
 t('Golden <em>Honey</em>','රන්වන් <em>මී පැණි</em>','பொன்னிறத் <em>தேன்</em>'),
 t('Dried <em>Mango</em>','වියළි <em>අඹ</em>','உலர்ந்த <em>மாம்பழம்</em>'),
 t('Ceylon <em>Coffee</em>','ලංකා <em>කෝපි</em>','இலங்கைக் <em>காப்பி</em>')
]
const tastingNotes=()=>[
 t('Rich, full-bodied black tea with a deep amber glow. Pour it plain or add a splash of milk.','රන්වන් කහට පැහැයෙන් යුතු කළු තේ කෝප්පයක්. කිරි සමඟ හෝ කහට ලෙස රස විඳින්න.','செறிந்த சுவையுடன் பொன்னிறக் கறுப்புத் தேநீர். தனியாகவோ பாலுடனோ சுவையுங்கள்.'),
 t('A spoonful of golden honey to swirl into tea, drizzle over fruit or spread on toast.','තේ කෝප්පයට එක් කරන්න. නැවුම් පලතුරු හෝ පාන් සමඟ රස විඳින්න.','தேநீரில் கலக்கவும், பழங்களில் ஊற்றவும், ரொட்டியில் தடவவும் ஏற்ற பொன்னிறத் தேன்.'),
 t('Golden slices of dried mango, sweet and tangy with a soft, chewy bite.','මිහිරි පැණි රසට ඇඹුල් රස මුසු වූ, රන්වන් පැහැති වියළි අඹ පෙති.','இனிப்பும் புளிப்பும் கலந்த மென்மையான பொன்னிற உலர் மாம்பழத் துண்டுகள்.'),
 t('Start the day with the deep aroma of Ceylon coffee, one freshly brewed cup at a time.','නැවුම්ව පිළියෙල කළ ලංකා කෝපි කෝප්පයක සුවඳින් දවස අරඹන්න.','புதிதாகத் தயாரித்த இலங்கைக் காப்பியின் செறிந்த மணத்துடன் நாளைத் தொடங்குங்கள்.')
]
function tasteCard(i,k){
 const p=P[i], desc=tourCustom(i,k)?tr(p.desc):tastingNotes()[k]
 return `<article class="tchapter taste${k}" ${k?'inert':''}>
  <div class="tasteCopy">
   <div class="tnum">${reserveLabel()} <span></span> 0${k+1} / 04</div>
   <h2>${tourCustom(i,k)?tr(p.name):tasteTitles()[k]}</h2>
   <p>${desc}</p>
   <div class="tprice"><span data-unit="${i}">${money(Flash.unit(i))}</span> <small>· &nbsp;${esc(p.size)}</small></div>
   <div class="tactions">${b(icon('bag')+addText(),'add('+i+')','rcta')}${b(t('View details','විස්තර බලන්න','விவரங்கள்')+arrowArt,'detail('+i+')','topen')}</div>
  </div>
  <button class="tpack" aria-label="${tr(p.name)}" onclick="detail(${i})"><img class="${tourCustom(i,k)?'customPack':''}" src="${tourCustom(i,k)?p.img:'media/pop'+[1,2,0,3][k]+'.webp'}" alt="" decoding="async"></button>
 </article>`
}
function reserveStore(){
 const shortLabels=[tr(C[0]),tr(C[3]),t('Mango','අඹ','மாம்பழம்'),tr(C[7])]
 const tour=reserveIds.map((i,k)=>b('<span>0'+(k+1)+'</span> '+(tourCustom(i,k)?tr(C[P[i].cat]):shortLabels[k])+'<i></i>','toTaste('+k+')','tjump')).join('')
 $('store').innerHTML=`<section id="tasting" aria-label="${reserveLabel()}">
 <div class="tstage" id="tasteStage">
 <div class="tglow"></div>
 <div class="torbit" aria-hidden="true"><i></i><i></i></div>
 <div class="tframe">${reserveIds.map(tasteCard).join('')}</div>
 <div class="tsteps">${tour}${b( N()[1]+arrowArt,'shop()','tskip')}</div>
 </div></section>
 <section id="catalog" tabindex="-1" class="wrap section">
 <div class="rshop">${reserveKicker(custom(site.catalogTag,reserveName()))}<h2>${t('The <em>collection</em>','අපේ නිෂ්පාදන','எங்கள் தொகுப்பு')}</h2>
 <div class="rfind">${b(icon('search')+N()[5],'searchBox()','plain')}${b(icon('heart')+wish(),'saved()','plain')}</div></div>
 <div class="filters" id="filters"></div><div class="products" id="products"></div></section>
 <section class="rgift"><div class="rgiftphoto"><img src="${artSrc(site.basketPhoto)}" alt="" loading="lazy"></div>
 <div>${reserveKicker(esc(site.brand))}<h2>${custom(site.giftTitle,giftTitle())}</h2><p>${custom(site.giftBody,t('Fill a gift pack or hamper with their favourites. Add your own message and choose where we’ll deliver it.','තෑගි පෙට්ටියකට හෝ කූඩයකට ඔවුන් කැමති දේ තෝරන්න. ඔබේ පණිවිඩයත් අප එය යැවිය යුතු ලිපිනයත් එක් කරන්න.','பரிசுப் பெட்டி அல்லது கூடையில் விருப்பமான பொருட்களைத் தேர்ந்தெடுத்து உங்கள் வாழ்த்தையும் விநியோக முகவரியையும் சேர்க்கவும்.'))}</p>${b(giftArt+giftTitle(),'openGift()','rcta')}${b(trioName()+arrowArt,'builder()','alsoTrio')}</div></section>`
 renderShop()
 placeSections()
 setupReserve()
}

// Distance travelled through each sticky section drives the scene, in both directions.
const rc = v => Math.max(0,Math.min(1,v))
const rEase = v => (1-Math.cos(Math.PI*rc(v)))/2
const palette = [[6,40,31],[98,50,13],[136,46,11],[56,15,23]]
let rFrame=0,rMounted=false,rElements,rSelected=0
function toTaste(k){
 shut()
 const r=rElements,top=scrollY+r.tour.getBoundingClientRect().top
 rSelected=k
 const span=r.tour.offsetHeight-r.stage.offsetHeight
 window.scrollTo({top:top+(paused?0:span*(k+.14)/3.28),behavior:paused?'instant':'smooth'})
 requestReserve()
}
function requestReserve(){
 if(!rFrame)rFrame=requestAnimationFrame(paintReserve)
}
function paintReserve(time){
 rFrame=0
 const r=rElements,y=scrollY
 const heroHeight=r.landing.offsetHeight
 const pos=r.tour.getBoundingClientRect(),h=r.stage.offsetHeight
 const total=document.documentElement.scrollHeight-innerHeight
 const gift=r.gift.getBoundingClientRect()
 const distance=rc(-pos.top/Math.max(1,pos.height-h))
 // Settle the artwork on the nearest item when the hand stops between chapters.
 // Never change the document scroll position during a wheel or touch gesture.
 const raw=paused||innerHeight<=580?rSelected:Math.min(3,Math.max(0,distance*3.28-.14))
 if(r.raw!==raw){
  r.raw=raw
  clearTimeout(r.settle)
  r.atRest=false
  if(!paused && raw>0 && raw<3)r.settle=setTimeout(()=>{r.atRest=true;requestReserve()},135)
 }
 const goal=r.atRest?Math.round(raw):raw
 const dt=Math.min(60,time-(r.time??time-16))
 r.time=time
 if(r.display==null || paused || raw===0 || raw===3 || Math.abs(goal-r.display)<.001)r.display=goal
 else{
  r.display+=(goal-r.display)*(1-Math.exp(-dt/(r.atRest?70:35)))
  requestReserve()
 }
 const track=r.display
 const idx=Math.round(track),progress=paused?0:rc(y/heroHeight)
 r.nav.classList.toggle('pinned',y>42)
 r.navline.style.transform='scaleX('+rc(y/Math.max(1,total))+')'
 if(y<heroHeight*1.4||r.last!==1){
  r.last=progress
  r.landing.style.setProperty('--travel',progress)
  r.title.inert=progress>.48
  r.still.inert=progress>.55
  r.foot.inert=progress>.41
 }
 if(pos.top<innerHeight*1.1 && pos.bottom>-h*.1 || r.index==null || paused){
  const enter=paused?1:rEase((innerHeight-pos.top)/innerHeight)
  const exit=paused?0:rc(1-pos.bottom/h)
  const angle=paused?0:distance*205+(enter-1)*100
  const left=Math.floor(track),right=Math.min(3,left+1),blend=rEase((track-left-.12)/.76)
  const bg=palette[left].map((v,j)=>Math.round(v+(palette[right][j]-v)*blend))
  r.stage.style.backgroundColor='rgb('+bg.join(',')+')'
  r.stage.style.setProperty('--orbit',angle+'deg')
  r.stage.style.setProperty('--arrive',enter)
  r.stage.style.setProperty('--leave',exit)
  for(let k=0;k<4;k++){
   const offset=k-track,abs=Math.abs(offset),on=k===idx
   const art=r.cards[k],pt=r.jumps[k]
   if(r.index!==idx){
    art.inert=!on
    pt.setAttribute('aria-current',on?'step':'false')
   }
   pt.style.setProperty('--step',rc((track-k+.2)/.87))
   art.style.visibility=abs<.82?'visible':'hidden'
   if(abs>=.82)continue
   const d=Math.sign(offset)*rEase((abs-.04)/.92)
   const opacity=1-rEase((abs-.22)/.57)
   art.style.setProperty('--swing',d)
   art.style.setProperty('--artOpacity',opacity)
   art.style.setProperty('--copyOpacity',on ? .43+.57*(1-rEase((abs-.31)/.21)) : 0)
  }
  r.index=idx
 }
 if(gift.top<innerHeight+120&&gift.bottom>-120) r.gift.style.setProperty('--gift',paused?0:rc((innerHeight-gift.top)/(innerHeight+gift.height))-.5)
}
function setupReserve(){
 document.body.classList.toggle('rquiet',paused)
 const theater=$('landing')
 if(rElements)clearTimeout(rElements.settle)
 rElements={landing:theater,still:theater.querySelector('.rstill'),nav:$('header'),navline:$('rProgress'),tour:$('tasting'),stage:$('tasteStage'),cards:document.querySelectorAll('.tchapter'),jumps:document.querySelectorAll('.tjump'),title:theater.querySelector('.rtitle'),foot:theater.querySelector('.rfoot'),gift:document.querySelector('.rgift')}
 theater.onpointermove=e=>{
  if(paused||e.pointerType!=='mouse')return
  theater.style.setProperty('--mx',e.clientX/innerWidth-.5)
  theater.style.setProperty('--my',e.clientY/innerHeight-.5)
 }
 theater.onpointerleave=()=>{theater.style.setProperty('--mx',0);theater.style.setProperty('--my',0)}
 const stage=rElements.stage
 let origin
 stage.ontouchstart=e=>{origin=e.touches.length===1?e.touches[0]:null}
 stage.ontouchend=e=>{
  if(!origin || e.touches.length || e.changedTouches.length!==1)return
  const x=e.changedTouches[0].clientX-origin.clientX,y=e.changedTouches[0].clientY-origin.clientY
  if(Math.abs(x)>54 && Math.abs(x)>Math.abs(y)*1.7)toTaste(Math.min(3,Math.max(0,(rElements.index||0)-Math.sign(x))))
  origin=null
 }
 if(!rMounted){
  rMounted=true
  window.addEventListener('scroll',requestReserve,{passive:true})
  window.addEventListener('resize',requestReserve)
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{
   rSelected=rElements.index||0;paused=!site.motion||get('quiet',false)||e.matches;document.body.classList.toggle('rquiet',paused);requestReserve()
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&soundOn)soundscape()})
  window.addEventListener('pagehide',()=>{if(soundOn)soundscape()})
 }
 requestReserve()
}

// Optional, locally synthesized wind and bird calls. No autoplay or streamed audio.
let wind,windLevel,birdTimer,soundOn=false
function renderSound(){
 const btn=$('rsound'),quick=$('quickMute')
 quick.hidden=!soundOn
 quick.setAttribute('aria-label',t('Mute sound','හඬ නවතන්න','ஒலியை நிறுத்து'))
 quick.innerHTML='<span class="rwaves" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'
 btn.setAttribute('aria-pressed',soundOn)
 btn.innerHTML='<span class="rwaves"><i></i><i></i><i></i><i></i><i></i></span>'+(soundOn?t('Sound on','හඬ සක්‍රියයි','ஒலி இயங்குகிறது'):t('Sound off','හඬ අක්‍රියයි','ஒலி முடக்கப்பட்டது'))
}
function forestCall(){
 if(!soundOn)return
 const start=wind.currentTime+.23,f=1350+Math.random()*750
 for(const [d,m,end] of [[0,.76,1],[.17,1.17,.94],[.39,.84,1.1]]){
  const a=wind.createOscillator(),gain=wind.createGain(),at=start+d
  a.frequency.setValueAtTime(f*m,at)
  a.frequency.exponentialRampToValueAtTime(f*end,at+.125)
  gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.024,at+.03);gain.gain.exponentialRampToValueAtTime(.0001,at+.19)
  a.connect(gain).connect(windLevel);a.start(at);a.stop(at+.2)
 }
 birdTimer=setTimeout(forestCall,4500+Math.random()*8000)
}
async function soundscape(){
 try{
  if(!wind){
   wind=new (window.AudioContext||window.webkitAudioContext)()
   windLevel=wind.createGain();windLevel.gain.value=0;windLevel.connect(wind.destination)
   const buff=wind.createBuffer(1,wind.sampleRate*6,wind.sampleRate),samples=buff.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
   const src=wind.createBufferSource(),low=wind.createBiquadFilter(),breath=wind.createOscillator(),depth=wind.createGain()
   low.type='lowpass';low.frequency.value=560;depth.gain.value=195;breath.frequency.value=.093
   src.buffer=buff;src.loop=true;src.connect(low).connect(windLevel);breath.connect(depth).connect(low.frequency);breath.start();src.start()
  }
  if(!soundOn)await wind.resume()
  soundOn=!soundOn
  clearTimeout(birdTimer);windLevel.gain.setTargetAtTime(soundOn ? .34 : 0,wind.currentTime,.17)
  if(soundOn)forestCall()
  else setTimeout(()=>{if(!soundOn)wind.suspend()},800)
  renderSound()
 }catch(e){toast(t('Audio is unavailable','හඬ ලබා ගත නොහැක','ஒலி கிடைக்கவில்லை'))}
}
